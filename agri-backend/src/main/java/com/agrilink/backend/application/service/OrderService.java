package com.agrilink.backend.application.service;

import com.agrilink.backend.api.mapper.DtoMapper;
import com.agrilink.backend.application.event.DomainEvents.LowStockEvent;
import com.agrilink.backend.application.event.DomainEvents.OrderPlacedEvent;
import com.agrilink.backend.application.event.DomainEvents.OrderStatusChangedEvent;
import com.agrilink.common.dto.OrderDtos.*;
import com.agrilink.common.enums.OrderStatus;
import com.agrilink.common.enums.ProductStatus;
import com.agrilink.common.enums.Role;
import com.agrilink.domain.exception.*;
import com.agrilink.domain.model.Order;
import com.agrilink.domain.model.OrderItem;
import com.agrilink.domain.model.OrderStatusHistory;
import com.agrilink.domain.model.Product;
import com.agrilink.domain.port.OrderRepositoryPort;
import com.agrilink.domain.port.ProductRepositoryPort;
import com.agrilink.domain.rule.OrderStateMachine;
import java.time.Instant;
import java.util.*;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {
    private final OrderRepositoryPort orderRepo;
    private final ProductRepositoryPort productRepo;
    private final ApplicationEventPublisher eventPublisher;

    public OrderService(OrderRepositoryPort orderRepo,
                        ProductRepositoryPort productRepo,
                        ApplicationEventPublisher eventPublisher) {
        this.orderRepo = orderRepo;
        this.productRepo = productRepo;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public OrderResponse placeOrder(UUID buyerId, PlaceOrderRequest req) {
        if (req.submissionToken() != null && !req.submissionToken().isBlank()
                && orderRepo.existsBySubmissionToken(req.submissionToken().trim())) {
            throw new ConflictException("DUPLICATE_SUBMISSION", "This purchase request has already been submitted.");
        }

        List<OrderItem> builtItems = new ArrayList<>();
        List<Product> postDecrementProducts = new ArrayList<>();

        for (OrderItemRequest itemReq : req.items()) {
            Product product = productRepo.findById(itemReq.productId())
                    .orElseThrow(() -> new NotFoundException("Product not found: " + itemReq.productId()));

            if (product.status() != ProductStatus.ACTIVE) {
                throw new ValidationException("Product '" + product.name() + "' is not currently available.");
            }
            if (!product.sellerId().equals(req.sellerId())) {
                throw new ValidationException("All items in a purchase request must belong to the selected seller.");
            }

            Product updatedProduct = reserveProductStock(product, itemReq.quantity(), false);
            builtItems.add(OrderItem.create(
                    product.id(), product.name(), product.unit(), product.sellerId(),
                    itemReq.quantity(), product.price()
            ));

            if (updatedProduct != null) {
                postDecrementProducts.add(updatedProduct);
            }
        }

        Order order = Order.builder(buyerId, req.sellerId())
                .items(builtItems)
                .note(req.note() != null ? req.note().trim() : null)
                .submissionToken(req.submissionToken() != null && !req.submissionToken().isBlank()
                        ? req.submissionToken().trim() : null)
                .build();

        Order saved = orderRepo.save(order);
        orderRepo.saveHistory(new OrderStatusHistory(
                UUID.randomUUID(), saved.id(), null, OrderStatus.PENDING,
                buyerId, saved.buyerName(), "Purchase request submitted", Instant.now()
        ));

        eventPublisher.publishEvent(new OrderPlacedEvent(saved.id(), saved.buyerId(), saved.sellerId(), saved.totalAmount()));
        publishLowStockEvents(postDecrementProducts);
        return DtoMapper.toOrderResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> listOrders(UUID userId, Role role, OrderStatus status) {
        List<Order> orders = switch (role) {
            case BUYER -> orderRepo.findByBuyerId(userId, status);
            case SELLER -> orderRepo.findBySellerId(userId, status);
            case ADMIN -> orderRepo.findAll(status);
        };
        return orders.stream().map(DtoMapper::toOrderResponse).toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrder(UUID userId, Role role, UUID orderId) {
        Order order = loadAuthorizedOrder(userId, role, orderId);
        return DtoMapper.toOrderResponse(order);
    }

    @Transactional(readOnly = true)
    public List<OrderStatusHistoryResponse> getHistory(UUID userId, Role role, UUID orderId) {
        loadAuthorizedOrder(userId, role, orderId);
        return orderRepo.findHistoryByOrderId(orderId).stream()
                .map(DtoMapper::toHistoryResponse)
                .toList();
    }

    @Transactional
    public OrderResponse transitionStatus(UUID actorId, Role actorRole, UUID orderId, TransitionOrderRequest req) {
        Order existing = loadAuthorizedOrder(actorId, actorRole, orderId);
        OrderStatus previous = existing.status();
        Order updated = existing.transitionTo(req.targetStatus(), actorRole, req.reason());

        List<Product> postDecrementProducts = new ArrayList<>();
        if (OrderStateMachine.reservesStockOnRecovery(previous, req.targetStatus())) {
            validateBuyerCancelledOrder(existing);
            for (OrderItem item : existing.items()) {
                Product product = productRepo.findById(item.productId())
                        .orElseThrow(() -> new NotFoundException("Product not found: " + item.productId()));
                Product postProduct = reserveProductStock(product, item.quantity(), true);
                if (postProduct != null) {
                    postDecrementProducts.add(postProduct);
                }
            }
        } else if (OrderStateMachine.restoresStock(req.targetStatus())) {
            for (OrderItem item : existing.items()) {
                productRepo.restoreStock(item.productId(), item.quantity());
            }
        }

        String historyReason = req.reason() != null && !req.reason().isBlank()
                ? req.reason().trim()
                : (OrderStateMachine.reservesStockOnRecovery(previous, req.targetStatus())
                        ? "Recovered by buyer" : null);

        Order saved = orderRepo.save(updated);
        orderRepo.saveHistory(new OrderStatusHistory(
                UUID.randomUUID(),
                saved.id(),
                previous,
                req.targetStatus(),
                actorId,
                null,
                historyReason,
                Instant.now()
        ));

        eventPublisher.publishEvent(new OrderStatusChangedEvent(
                saved.id(), saved.buyerId(), saved.sellerId(), saved.status(), actorId
        ));
        publishLowStockEvents(postDecrementProducts);
        return DtoMapper.toOrderResponse(saved);
    }

    @Transactional
    public void deleteOrder(UUID actorId, Role actorRole, UUID orderId) {
        Order existing = loadAuthorizedOrder(actorId, actorRole, orderId);
        if (existing.status() != OrderStatus.CANCELLED && existing.status() != OrderStatus.REJECTED) {
            throw new ConflictException("ORDER_NOT_REMOVABLE", "Only cancelled or rejected orders can be removed.");
        }
        orderRepo.deleteById(orderId);
    }

    private void validateBuyerCancelledOrder(Order existing) {
        boolean overriddenByAdmin = orderRepo.findHistoryByOrderId(existing.id()).stream()
                .filter(h -> h.toStatus() == OrderStatus.CANCELLED)
                .reduce((first, second) -> second)
                .map(lastCancel -> !lastCancel.changedBy().equals(existing.buyerId()))
                .orElse(false);
        if (overriddenByAdmin) {
            throw new ForbiddenException("Only orders cancelled by the buyer can be recovered.");
        }
    }

    private Product reserveProductStock(Product product, java.math.BigDecimal requestedQty, boolean recovering) {
        if (product.status() != ProductStatus.ACTIVE) {
            String prefix = recovering ? "Cannot recover order: product '" : "Product '";
            throw new ValidationException(prefix + product.name() + "' is not currently available.");
        }
        boolean decremented = productRepo.decrementStockIfAvailable(product.id(), requestedQty);
        if (!decremented) {
            String prefix = recovering ? "Cannot recover order: requested " : "Requested ";
            throw new InsufficientStockException(
                    prefix + requestedQty + " " + product.unit() + " of '" + product.name()
                            + "' exceeds available stock (" + product.quantity() + ")."
            );
        }
        return productRepo.findById(product.id()).orElse(null);
    }

    private void publishLowStockEvents(List<Product> updatedProducts) {
        for (Product updatedProduct : updatedProducts) {
            if (updatedProduct.isLowStock()) {
                eventPublisher.publishEvent(new LowStockEvent(
                        updatedProduct.id(), updatedProduct.sellerId(),
                        updatedProduct.name(), updatedProduct.quantity()
                ));
            }
        }
    }

    private Order loadAuthorizedOrder(UUID userId, Role role, UUID orderId) {
        Order order = orderRepo.findById(orderId)
                .orElseThrow(() -> new NotFoundException("Order not found."));
        if (role == Role.ADMIN) return order;
        if (role == Role.BUYER && order.buyerId().equals(userId)) return order;
        if (role == Role.SELLER && order.sellerId().equals(userId)) return order;
        throw new ForbiddenException("You do not have permission to access this order.");
    }
}
