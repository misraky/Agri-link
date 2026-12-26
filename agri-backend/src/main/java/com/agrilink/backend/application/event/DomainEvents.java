package com.agrilink.backend.application.event;

import com.agrilink.common.enums.OrderStatus;
import com.agrilink.common.enums.ProductStatus;
import com.agrilink.common.enums.UserStatus;
import java.math.BigDecimal;
import java.util.UUID;

public final class DomainEvents {
    private DomainEvents() {}

    public record OrderPlacedEvent(UUID orderId, UUID buyerId, UUID sellerId, BigDecimal totalAmount, UUID actorId) {}

    public record OrderStatusChangedEvent(UUID orderId, UUID buyerId, UUID sellerId, OrderStatus newStatus, UUID changedBy) {}

    public record LowStockEvent(UUID productId, UUID sellerId, String productName, BigDecimal remainingQuantity, UUID actorId) {}

    public record ProductModeratedEvent(UUID productId, UUID sellerId, String productName, ProductStatus newStatus, UUID actorId) {}

    public record UserStatusChangedEvent(UUID userId, UserStatus newStatus, UUID actorId) {}
}
