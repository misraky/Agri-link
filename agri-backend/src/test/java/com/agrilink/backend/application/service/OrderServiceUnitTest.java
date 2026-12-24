package com.agrilink.backend.application.service;

import com.agrilink.common.dto.OrderDtos.OrderItemRequest;
import com.agrilink.common.dto.OrderDtos.PlaceOrderRequest;
import com.agrilink.common.dto.OrderDtos.TransitionOrderRequest;
import com.agrilink.common.dto.PageResponse;
import com.agrilink.common.dto.ReportDtos.OrdersByStatusRow;
import com.agrilink.common.dto.ReportDtos.SalesReportRow;
import com.agrilink.common.enums.OrderStatus;
import com.agrilink.common.enums.ProductStatus;
import com.agrilink.common.enums.Role;
import com.agrilink.common.enums.Unit;
import com.agrilink.domain.exception.ConflictException;
import com.agrilink.domain.exception.ForbiddenException;
import com.agrilink.domain.exception.InsufficientStockException;
import com.agrilink.domain.model.*;
import com.agrilink.domain.port.OrderRepositoryPort;
import com.agrilink.domain.port.ProductRepositoryPort;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Fast database-free service unit test using in-memory port doubles (QA-2).
 */
class OrderServiceUnitTest {

    @Test
    void placesOverStockOrderWithoutReservingAndSellerApprovalChecksStock() {
        UUID sellerId = UUID.randomUUID();
        UUID buyerId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();

        InMemoryProductPort productPort = new InMemoryProductPort();
        productPort.save(new Product(
                productId, sellerId, "Seller", "+251900000", "Awi Farm", "Injibara",
                UUID.randomUUID(), "Cereals", "Teff", "Clean white teff",
                new BigDecimal("100.00"), new BigDecimal("20"), Unit.KG, "Injibara",
                ProductStatus.ACTIVE, 5, 0L, Instant.now(), List.of()
        ));
        InMemoryOrderPort orderPort = new InMemoryOrderPort();
        List<Object> publishedEvents = new ArrayList<>();
        ApplicationEventPublisher publisher = publishedEvents::add;

        OrderService service = new OrderService(orderPort, productPort, publisher);

        // Buyer may request any positive quantity; no stock is reserved on submission
        var orderResp = service.placeOrder(buyerId, new PlaceOrderRequest(
                sellerId, List.of(new OrderItemRequest(productId, new BigDecimal("50"))), "Note", "tok-1"
        ));

        assertEquals(OrderStatus.PENDING, orderResp.status());
        assertEquals(new BigDecimal("5000.00"), orderResp.totalAmount());
        assertEquals(new BigDecimal("20"), productPort.findById(productId).orElseThrow().quantity());
        assertEquals(1, publishedEvents.size());

        // Seller cannot accept an order above available stock
        assertThrows(InsufficientStockException.class, () ->
                service.transitionStatus(sellerId, Role.SELLER, orderResp.id(),
                        new TransitionOrderRequest(OrderStatus.ACCEPTED, null)));
        assertEquals(OrderStatus.PENDING, orderPort.findById(orderResp.id()).orElseThrow().status());
        assertEquals(new BigDecimal("20"), productPort.findById(productId).orElseThrow().quantity());

        // Seller rejects instead; stock still unchanged
        var rejected = service.transitionStatus(sellerId, Role.SELLER, orderResp.id(),
                new TransitionOrderRequest(OrderStatus.REJECTED, "Cannot fulfil 50 KG"));
        assertEquals(OrderStatus.REJECTED, rejected.status());
        assertEquals(new BigDecimal("20"), productPort.findById(productId).orElseThrow().quantity());

        // Seller can remove rejected order
        service.deleteOrder(sellerId, Role.SELLER, orderResp.id());
        assertTrue(orderPort.findById(orderResp.id()).isEmpty());
    }

    @Test
    void deleteOrderAllowsOnlyCancelledOrRejected() {
        UUID sellerId = UUID.randomUUID();
        UUID buyerId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();

        InMemoryProductPort productPort = new InMemoryProductPort();
        productPort.save(new Product(
                productId, sellerId, "Seller", "+251900000", "Awi Farm", "Injibara",
                UUID.randomUUID(), "Cereals", "Teff", "Clean white teff",
                new BigDecimal("100.00"), new BigDecimal("20"), Unit.KG, "Injibara",
                ProductStatus.ACTIVE, 5, 0L, Instant.now(), List.of()
        ));
        InMemoryOrderPort orderPort = new InMemoryOrderPort();
        OrderService service = new OrderService(orderPort, productPort, e -> {});

        var orderResp = service.placeOrder(buyerId, new PlaceOrderRequest(
                sellerId, List.of(new OrderItemRequest(productId, new BigDecimal("2"))), null, "del-tok-1"
        ));

        assertThrows(ConflictException.class, () -> service.deleteOrder(buyerId, Role.BUYER, orderResp.id()));

        service.transitionStatus(buyerId, Role.BUYER, orderResp.id(),
                new TransitionOrderRequest(OrderStatus.CANCELLED, "No longer needed"));
        service.deleteOrder(buyerId, Role.BUYER, orderResp.id());

        assertTrue(orderPort.findById(orderResp.id()).isEmpty());
        assertTrue(orderPort.findHistoryByOrderId(orderResp.id()).isEmpty());
    }

    @Test
    void sellerAcceptReservesStockAdminCancelRestoresItAndPendingRecoveryDoesNotTouchStock() {
        UUID sellerId = UUID.randomUUID();
        UUID buyerId = UUID.randomUUID();
        UUID adminId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();

        InMemoryProductPort productPort = new InMemoryProductPort();
        productPort.save(new Product(
                productId, sellerId, "Seller", "+251900000", "Awi Farm", "Injibara",
                UUID.randomUUID(), "Cereals", "Teff", "Clean white teff",
                new BigDecimal("100.00"), new BigDecimal("10"), Unit.KG, "Injibara",
                ProductStatus.ACTIVE, 5, 0L, Instant.now(), List.of()
        ));
        InMemoryOrderPort orderPort = new InMemoryOrderPort();
        OrderService service = new OrderService(orderPort, productPort, e -> {});

        // Buyer places order for 7 KG; stock is untouched until the seller accepts
        var orderResp = service.placeOrder(buyerId, new PlaceOrderRequest(
                sellerId, List.of(new OrderItemRequest(productId, new BigDecimal("7"))), null, "rec-tok-1"
        ));
        assertEquals(new BigDecimal("10"), productPort.findById(productId).orElseThrow().quantity());

        // Buyer cancels and recovers -> still PENDING, stock untouched
        service.transitionStatus(buyerId, Role.BUYER, orderResp.id(),
                new TransitionOrderRequest(OrderStatus.CANCELLED, "Misclick"));
        var recovered = service.transitionStatus(buyerId, Role.BUYER, orderResp.id(),
                new TransitionOrderRequest(OrderStatus.PENDING, "Recovered by buyer"));
        assertEquals(OrderStatus.PENDING, recovered.status());
        assertEquals(new BigDecimal("10"), productPort.findById(productId).orElseThrow().quantity());

        // Seller accepts -> stock becomes 3
        service.transitionStatus(sellerId, Role.SELLER, orderResp.id(),
                new TransitionOrderRequest(OrderStatus.ACCEPTED, null));
        assertEquals(new BigDecimal("3"), productPort.findById(productId).orElseThrow().quantity());

        // Admin cancels accepted order -> stock restored to 10
        service.transitionStatus(adminId, Role.ADMIN, orderResp.id(),
                new TransitionOrderRequest(OrderStatus.CANCELLED, "Policy hold"));
        assertEquals(new BigDecimal("10"), productPort.findById(productId).orElseThrow().quantity());

        // Admin-cancelled pending order cannot be recovered by buyer
        var secondOrder = service.placeOrder(buyerId, new PlaceOrderRequest(
                sellerId, List.of(new OrderItemRequest(productId, new BigDecimal("2"))), null, "rec-tok-2"
        ));
        service.transitionStatus(adminId, Role.ADMIN, secondOrder.id(),
                new TransitionOrderRequest(OrderStatus.CANCELLED, "Policy hold"));
        assertThrows(ForbiddenException.class, () ->
                service.transitionStatus(buyerId, Role.BUYER, secondOrder.id(),
                        new TransitionOrderRequest(OrderStatus.PENDING, null)));
        assertEquals(new BigDecimal("10"), productPort.findById(productId).orElseThrow().quantity());
    }

    static class InMemoryProductPort implements ProductRepositoryPort {
        final Map<UUID, Product> store = new HashMap<>();

        @Override public Optional<Product> findById(UUID id) { return Optional.ofNullable(store.get(id)); }
        @Override public PageResponse<Product> search(ProductSearchCriteria c, int p, int s, String sb, String sd) {
            return new PageResponse<>(List.copyOf(store.values()), p, s, store.size(), 1);
        }
        @Override public Product save(Product p) { store.put(p.id(), p); return p; }
        @Override public List<Product> saveAll(List<Product> products) { products.forEach(this::save); return products; }

        @Override public boolean decrementStockIfAvailable(UUID productId, BigDecimal qty) {
            Product p = store.get(productId);
            if (p == null || p.quantity().compareTo(qty) < 0) return false;
            save(withQty(p, p.quantity().subtract(qty)));
            return true;
        }

        @Override public void restoreStock(UUID productId, BigDecimal qty) {
            Product p = store.get(productId);
            if (p != null) save(withQty(p, p.quantity().add(qty)));
        }

        private Product withQty(Product p, BigDecimal q) {
            return new Product(p.id(), p.sellerId(), p.sellerName(), p.sellerPhone(), p.sellerBusinessName(),
                    p.sellerLocation(), p.categoryId(), p.categoryName(), p.name(), p.description(),
                    p.price(), q, p.unit(), p.location(), p.status(), p.lowStockThreshold(),
                    p.version() + 1, p.createdAt(), p.images());
        }

        @Override public long countImages(UUID productId) { return 0; }
        @Override public ProductImage saveImage(ProductImage image) { return image; }
        @Override public Optional<ProductImage> findImageById(UUID imageId) { return Optional.empty(); }
        @Override public void deleteImage(UUID imageId) {}
        @Override public long countByStatus(ProductStatus status) { return store.size(); }
        @Override public List<Product> findLowStockBySeller(UUID sellerId) { return List.of(); }
    }

    static class InMemoryOrderPort implements OrderRepositoryPort {
        final Map<UUID, Order> orders = new HashMap<>();
        final List<OrderStatusHistory> history = new ArrayList<>();

        @Override public Optional<Order> findById(UUID id) { return Optional.ofNullable(orders.get(id)); }
        @Override public boolean existsBySubmissionToken(String t) {
            return orders.values().stream().anyMatch(o -> t.equals(o.submissionToken()));
        }
        @Override public Order save(Order order) { orders.put(order.id(), order); return order; }
        @Override public OrderStatusHistory saveHistory(OrderStatusHistory h) { history.add(h); return h; }
        @Override public List<OrderStatusHistory> findHistoryByOrderId(UUID id) {
            return history.stream().filter(h -> h.orderId().equals(id)).toList();
        }
        @Override public void deleteById(UUID id) {
            orders.remove(id);
            history.removeIf(h -> h.orderId().equals(id));
        }
        @Override public List<Order> findByBuyerId(UUID b, OrderStatus s) { return List.of(); }
        @Override public List<Order> findBySellerId(UUID se, OrderStatus s) { return List.of(); }
        @Override public List<Order> findAll(OrderStatus s) { return List.of(); }
        @Override public List<UUID> findActiveOrderIdsBySellerId(UUID se) { return List.of(); }
        @Override public List<UUID> findActiveOrderIdsByBuyerId(UUID b) { return List.of(); }
        @Override public List<SalesReportRow> aggregateSales(UUID s, String g, Instant f, Instant t) { return List.of(); }
        @Override public List<OrdersByStatusRow> aggregateByStatus(UUID s, Instant f, Instant t) { return List.of(); }
        @Override public long countAll() { return orders.size(); }
        @Override public long countByStatus(OrderStatus s) { return 0; }
    }
}
