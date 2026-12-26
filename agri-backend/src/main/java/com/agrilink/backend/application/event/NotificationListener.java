package com.agrilink.backend.application.event;

import com.agrilink.backend.application.event.DomainEvents.*;
import com.agrilink.backend.application.service.NotificationService;
import com.agrilink.common.enums.NotificationType;
import com.agrilink.common.enums.OrderStatus;
import com.agrilink.domain.model.User;
import com.agrilink.domain.port.OrderRepositoryPort;
import com.agrilink.domain.port.UserRepositoryPort;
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
 * Every notification records the actor who triggered the action so recipients can see who did it.
 */
@Component
public class NotificationListener {
    private static final Logger log = LoggerFactory.getLogger(NotificationListener.class);
    private final NotificationService notificationService;
    private final OrderRepositoryPort orderRepo;
    private final UserRepositoryPort userRepo;

    public NotificationListener(NotificationService notificationService,
                                OrderRepositoryPort orderRepo,
                                UserRepositoryPort userRepo) {
        this.notificationService = notificationService;
        this.orderRepo = orderRepo;
        this.userRepo = userRepo;
    }

    @Async("agrilinkTaskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onOrderPlaced(OrderPlacedEvent event) {
        try {
            List<UUID> activeSellerIds = orderRepo.findActiveOrderIdsBySellerId(event.sellerId());
            int orderNum = resolveOrderNumber(activeSellerIds, event.orderId());
            Actor actor = resolveActor(event.actorId(), event.buyerId(), event.sellerId());
            create(
                    event.sellerId(),
                    NotificationType.ORDER_PLACED,
                    "New purchase request received",
                    "Order #" + orderNum + " for ETB " + event.totalAmount() + " was placed by "
                            + actor.name() + " and awaits your review.",
                    "ORDER",
                    event.orderId(),
                    actor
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
            Actor actor = resolveActor(event.changedBy(), event.buyerId(), event.sellerId());

            if (event.newStatus() == OrderStatus.CANCELLED && !event.changedBy().equals(event.sellerId())) {
                if (event.changedBy().equals(event.buyerId())) {
                    create(
                            event.sellerId(),
                            NotificationType.ORDER_STATUS_CHANGED,
                            "Order status updated",
                            "Order cancelled by " + actor.name() + ". Active orders: " + activeSellerCount + ".",
                            "ORDER",
                            event.orderId(),
                            actor
                    );
                } else {
                    // Admin cancellation notifies both buyer and seller
                    create(
                            event.buyerId(),
                            NotificationType.ORDER_STATUS_CHANGED,
                            "Order status updated",
                            "Your order was cancelled by " + actor.name() + ".",
                            "ORDER",
                            event.orderId(),
                            actor
                    );
                    create(
                            event.sellerId(),
                            NotificationType.ORDER_STATUS_CHANGED,
                            "Order status updated",
                            "Order updated to CANCELLED by " + actor.name() + ". Active orders: " + activeSellerCount + ".",
                            "ORDER",
                            event.orderId(),
                            actor
                    );
                }
                return;
            }

            UUID recipient = event.changedBy().equals(event.sellerId()) ? event.buyerId() : event.sellerId();
            if (event.newStatus() == OrderStatus.CANCELLED || event.newStatus() == OrderStatus.REJECTED) {
                String message = recipient.equals(event.sellerId())
                        ? "Order transitioned to " + event.newStatus() + " by " + actor.name()
                                + ". Active orders: " + activeSellerCount + "."
                        : "Your order was " + event.newStatus() + " by " + actor.name() + ".";
                create(
                        recipient,
                        NotificationType.ORDER_STATUS_CHANGED,
                        "Order status updated",
                        message,
                        "ORDER",
                        event.orderId(),
                        actor
                );
                return;
            }

            if (event.newStatus() == OrderStatus.PENDING) {
                int orderNum = resolveOrderNumber(activeSellerIds, event.orderId());
                create(
                        event.sellerId(),
                        NotificationType.ORDER_STATUS_CHANGED,
                        "Order recovered by buyer",
                        "Order #" + orderNum + " was recovered by " + actor.name() + " and awaits your review.",
                        "ORDER",
                        event.orderId(),
                        actor
                );
                return;
            }

            List<UUID> recipientActiveIds = recipient.equals(event.sellerId())
                    ? activeSellerIds
                    : orderRepo.findActiveOrderIdsByBuyerId(event.buyerId());
            int orderNum = resolveOrderNumber(recipientActiveIds, event.orderId());
            create(
                    recipient,
                    NotificationType.ORDER_STATUS_CHANGED,
                    "Order status updated",
                    "Order #" + orderNum + " transitioned to " + event.newStatus() + " by " + actor.name() + ".",
                    "ORDER",
                    event.orderId(),
                    actor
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
            Actor actor = resolveActor(event.actorId(), null, event.sellerId());
            create(
                    event.sellerId(),
                    NotificationType.LOW_STOCK,
                    "Low stock alert: " + event.productName(),
                    "Remaining quantity for " + event.productName() + " is " + event.remainingQuantity()
                            + ". Stock changed by " + actor.name() + ".",
                    "PRODUCT",
                    event.productId(),
                    actor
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
            Actor actor = resolveActor(event.actorId(), null, null);
            create(
                    event.sellerId(),
                    NotificationType.PRODUCT_MODERATED,
                    "Product listing status updated",
                    "Your listing '" + event.productName() + "' is now " + event.newStatus()
                            + ", updated by " + actor.name() + ".",
                    "PRODUCT",
                    event.productId(),
                    actor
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
            Actor actor = resolveActor(event.actorId(), null, null);
            create(
                    event.userId(),
                    NotificationType.ACCOUNT_UPDATED,
                    "Account status updated",
                    "Your account status has been updated to " + event.newStatus() + " by " + actor.name() + ".",
                    "USER",
                    event.userId(),
                    actor
            );
        } catch (Exception ex) {
            log.warn("Failed to persist account notification for user {}: {}", event.userId(), ex.getMessage());
        }
    }

    private Actor resolveActor(UUID actorId, UUID buyerId, UUID sellerId) {
        if (actorId == null) {
            return new Actor(null, "the system");
        }
        String name = userRepo.findById(actorId).map(User::fullName)
                .filter(n -> n != null && !n.isBlank())
                .orElseGet(() -> {
                    if (actorId.equals(buyerId)) return "the buyer";
                    if (actorId.equals(sellerId)) return "the seller";
                    return "an administrator";
                });
        return new Actor(actorId, name);
    }

    private void create(UUID recipientId, NotificationType type, String title, String message,
                        String referenceType, UUID referenceId, Actor actor) {
        notificationService.create(recipientId, type, title, message,
                referenceType, referenceId, actor.id(), actor.name());
    }

    private record Actor(UUID id, String name) {}

    private int resolveOrderNumber(List<UUID> orderedActiveIds, UUID orderId) {
        int idx = orderedActiveIds.indexOf(orderId);
        return idx >= 0 ? idx + 1 : Math.max(1, orderedActiveIds.size());
    }
}
