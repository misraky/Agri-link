package com.agrilink.backend.application.event;

import com.agrilink.backend.application.event.DomainEvents.*;
import com.agrilink.backend.application.service.NotificationService;
import com.agrilink.common.enums.NotificationType;
import com.agrilink.common.enums.OrderStatus;
import com.agrilink.domain.port.OrderRepositoryPort;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Observer listener that creates notifications asynchronously AFTER the originating transaction commits.
 */
@Component
public class NotificationListener {
    private static final Logger log = LoggerFactory.getLogger(NotificationListener.class);
    private final NotificationService notificationService;
    private final OrderRepositoryPort orderRepo;

    public NotificationListener(NotificationService notificationService, OrderRepositoryPort orderRepo) {
        this.notificationService = notificationService;
        this.orderRepo = orderRepo;
    }

    @Async("agrilinkTaskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onOrderPlaced(OrderPlacedEvent event) {
        try {
            List<UUID> activeSellerIds = orderRepo.findActiveOrderIdsBySellerId(event.sellerId());
            int orderNum = resolveOrderNumber(activeSellerIds, event.orderId());
            notificationService.create(
                    event.sellerId(),
                    NotificationType.ORDER_PLACED,
                    "New purchase request received",
                    "Order #" + orderNum + " for ETB " + event.totalAmount() + " is awaiting your review.",
                    "ORDER",
                    event.orderId()
            );
        } catch (Exception ex) {
            log.warn("Failed to persist post-commit notification for order {}: {}", event.orderId(), ex.getMessage());
        }
    }

    @Async("agrilinkTaskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onOrderStatusChanged(OrderStatusChangedEvent event) {
        try {
            List<UUID> activeSellerIds = orderRepo.findActiveOrderIdsBySellerId(event.sellerId());
            int activeSellerCount = activeSellerIds.size();

            if (event.newStatus() == OrderStatus.CANCELLED && !event.changedBy().equals(event.sellerId())) {
                if (event.changedBy().equals(event.buyerId())) {
                    notificationService.create(
                            event.sellerId(),
                            NotificationType.ORDER_STATUS_CHANGED,
                            "Order status updated",
                            "Order cancelled by buyer. Active orders: " + activeSellerCount + ".",
                            "ORDER",
                            event.orderId()
                    );
                } else {
                    // Admin cancellation notifies both buyer and seller
                    notificationService.create(
                            event.buyerId(),
                            NotificationType.ORDER_STATUS_CHANGED,
                            "Order status updated",
                            "Your order was updated to CANCELLED.",
                            "ORDER",
                            event.orderId()
                    );
                    notificationService.create(
                            event.sellerId(),
                            NotificationType.ORDER_STATUS_CHANGED,
                            "Order status updated",
                            "Order updated to CANCELLED by admin. Active orders: " + activeSellerCount + ".",
                            "ORDER",
                            event.orderId()
                    );
                }
                return;
            }

            UUID recipient = event.changedBy().equals(event.sellerId()) ? event.buyerId() : event.sellerId();
            if (event.newStatus() == OrderStatus.CANCELLED || event.newStatus() == OrderStatus.REJECTED) {
                String message = recipient.equals(event.sellerId())
                        ? "Order transitioned to " + event.newStatus() + ". Active orders: " + activeSellerCount + "."
                        : "Your order was " + event.newStatus() + " by the seller.";
                notificationService.create(
                        recipient,
                        NotificationType.ORDER_STATUS_CHANGED,
                        "Order status updated",
                        message,
                        "ORDER",
                        event.orderId()
                );
                return;
            }

            if (event.newStatus() == OrderStatus.PENDING) {
                int orderNum = resolveOrderNumber(activeSellerIds, event.orderId());
                notificationService.create(
                        event.sellerId(),
                        NotificationType.ORDER_STATUS_CHANGED,
                        "Order recovered by buyer",
                        "Order #" + orderNum + " was recovered by the buyer and awaits your review.",
                        "ORDER",
                        event.orderId()
                );
                return;
            }

            List<UUID> recipientActiveIds = recipient.equals(event.sellerId())
                    ? activeSellerIds
                    : orderRepo.findActiveOrderIdsByBuyerId(event.buyerId());
            int orderNum = resolveOrderNumber(recipientActiveIds, event.orderId());
            notificationService.create(
                    recipient,
                    NotificationType.ORDER_STATUS_CHANGED,
                    "Order status updated",
                    "Order #" + orderNum + " transitioned to " + event.newStatus() + ".",
                    "ORDER",
                    event.orderId()
            );
        } catch (Exception ex) {
            log.warn("Failed to persist status notification for order {}: {}", event.orderId(), ex.getMessage());
        }
    }

    @Async("agrilinkTaskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onLowStock(LowStockEvent event) {
        try {
            notificationService.create(
                    event.sellerId(),
                    NotificationType.LOW_STOCK,
                    "Low stock alert: " + event.productName(),
                    "Remaining quantity for " + event.productName() + " is " + event.remainingQuantity() + ".",
                    "PRODUCT",
                    event.productId()
            );
        } catch (Exception ex) {
            log.warn("Failed to persist low-stock notification for product {}: {}", event.productId(), ex.getMessage());
        }
    }

    @Async("agrilinkTaskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onProductModerated(ProductModeratedEvent event) {
        try {
            notificationService.create(
                    event.sellerId(),
                    NotificationType.PRODUCT_MODERATED,
                    "Product listing status updated",
                    "Your listing '" + event.productName() + "' is now " + event.newStatus() + ".",
                    "PRODUCT",
                    event.productId()
            );
        } catch (Exception ex) {
            log.warn("Failed to persist moderation notification for product {}: {}", event.productId(), ex.getMessage());
        }
    }

    @Async("agrilinkTaskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onUserStatusChanged(UserStatusChangedEvent event) {
        try {
            notificationService.create(
                    event.userId(),
                    NotificationType.ACCOUNT_UPDATED,
                    "Account status updated",
                    "Your account status has been updated to " + event.newStatus() + ".",
                    "USER",
                    event.userId()
            );
        } catch (Exception ex) {
            log.warn("Failed to persist account notification for user {}: {}", event.userId(), ex.getMessage());
        }
    }

    private int resolveOrderNumber(List<UUID> orderedActiveIds, UUID orderId) {
        int idx = orderedActiveIds.indexOf(orderId);
        return idx >= 0 ? idx + 1 : Math.max(1, orderedActiveIds.size());
    }
}
