package com.agrilink.backend.api.mapper;

import com.agrilink.common.dto.AdminDtos.AuditEntryResponse;
import com.agrilink.common.dto.AuthDtos.SellerProfileDto;
import com.agrilink.common.dto.AuthDtos.UserProfileResponse;
import com.agrilink.common.dto.CategoryDtos.CategoryResponse;
import com.agrilink.common.dto.ContactDtos.ContactMessageResponse;
import com.agrilink.common.dto.NotificationDtos.NotificationResponse;
import com.agrilink.common.dto.OrderDtos.OrderItemResponse;
import com.agrilink.common.dto.OrderDtos.OrderResponse;
import com.agrilink.common.dto.OrderDtos.OrderStatusHistoryResponse;
import com.agrilink.common.dto.ProductDtos.ProductImageDto;
import com.agrilink.common.dto.ProductDtos.ProductResponse;
import com.agrilink.common.dto.ProductDtos.SellerSummaryDto;
import com.agrilink.domain.model.*;

public final class DtoMapper {
    private DtoMapper() {}

    public static UserProfileResponse toUserResponse(User u) {
        SellerProfileDto sp = u.sellerProfile() == null ? null : new SellerProfileDto(
                u.sellerProfile().businessName(),
                u.sellerProfile().location(),
                u.sellerProfile().description()
        );
        return new UserProfileResponse(
                u.id(), u.email(), u.fullName(), u.phone(), u.role(), u.status(), u.createdAt(), sp
        );
    }

    public static CategoryResponse toCategoryResponse(Category c) {
        return new CategoryResponse(c.id(), c.name(), c.description(), c.active());
    }

    public static ProductResponse toProductResponse(Product p) {
        return new ProductResponse(
                p.id(), p.name(), p.description(), p.price(), p.quantity(), p.unit(),
                p.location(), p.status(), p.lowStockThreshold(), p.isLowStock(),
                p.categoryId(), p.categoryName(),
                new SellerSummaryDto(p.sellerId(), p.sellerName(), p.sellerPhone(), p.sellerBusinessName(), p.sellerLocation()),
                p.images().stream().map(i -> new ProductImageDto(i.id(), i.contentType(), i.sizeBytes(), i.uploadedAt())).toList(),
                p.createdAt()
        );
    }

    public static OrderResponse toOrderResponse(Order o) {
        return new OrderResponse(
                o.id(), o.buyerId(), o.buyerName(), o.sellerId(), o.sellerName(),
                o.status(), o.totalAmount(), o.note(), o.createdAt(), o.updatedAt(),
                o.items().stream().map(i -> new OrderItemResponse(
                        i.id(), i.productId(), i.productName(), i.unit(), i.quantity(), i.unitPrice(), i.lineTotal()
                )).toList()
        );
    }

    public static OrderStatusHistoryResponse toHistoryResponse(OrderStatusHistory h) {
        return new OrderStatusHistoryResponse(
                h.id(), h.fromStatus(), h.toStatus(), h.changedBy(), h.changedByName(), h.reason(), h.changedAt()
        );
    }

    public static NotificationResponse toNotificationResponse(Notification n) {
        return new NotificationResponse(
                n.id(), n.type(), n.title(), n.message(), n.referenceType(), n.referenceId(),
                n.read(), n.createdAt(), n.actorId(), n.actorName()
        );
    }

    public static AuditEntryResponse toAuditResponse(AuditEntry a) {
        return new AuditEntryResponse(
                a.id(), a.actorId(), a.actorEmail(), a.action(), a.entityType(), a.entityId(), a.details(), a.createdAt()
        );
    }

    public static ContactMessageResponse toContactMessageResponse(ContactMessage m) {
        return new ContactMessageResponse(
                m.id(), m.fullName(), m.email(), m.subject(), m.message(), m.createdAt()
        );
    }
}
