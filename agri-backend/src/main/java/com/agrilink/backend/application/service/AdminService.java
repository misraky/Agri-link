package com.agrilink.backend.application.service;

import com.agrilink.backend.api.mapper.DtoMapper;
import com.agrilink.backend.application.event.DomainEvents.ProductModeratedEvent;
import com.agrilink.backend.application.event.DomainEvents.UserStatusChangedEvent;
import com.agrilink.common.dto.AdminDtos.AuditEntryResponse;
import com.agrilink.common.dto.AdminDtos.PlatformSummaryResponse;
import com.agrilink.common.dto.AuthDtos.UserProfileResponse;
import com.agrilink.common.dto.PageResponse;
import com.agrilink.common.dto.ProductDtos.ProductResponse;
import com.agrilink.common.enums.OrderStatus;
import com.agrilink.common.enums.ProductStatus;
import com.agrilink.common.enums.Role;
import com.agrilink.common.enums.UserStatus;
import com.agrilink.domain.exception.NotFoundException;
import com.agrilink.domain.exception.ValidationException;
import com.agrilink.domain.model.*;
import com.agrilink.domain.port.AuditRepositoryPort;
import com.agrilink.domain.port.OrderRepositoryPort;
import com.agrilink.domain.port.ProductRepositoryPort;
import com.agrilink.domain.port.UserRepositoryPort;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {
    private final UserRepositoryPort userRepo;
    private final ProductRepositoryPort productRepo;
    private final OrderRepositoryPort orderRepo;
    private final AuditRepositoryPort auditRepo;
    private final ApplicationEventPublisher eventPublisher;

    public AdminService(UserRepositoryPort userRepo,
                        ProductRepositoryPort productRepo,
                        OrderRepositoryPort orderRepo,
                        AuditRepositoryPort auditRepo,
                        ApplicationEventPublisher eventPublisher) {
        this.userRepo = userRepo;
        this.productRepo = productRepo;
        this.orderRepo = orderRepo;
        this.auditRepo = auditRepo;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public List<UserProfileResponse> listUsers() {
        return userRepo.findAll().stream().map(DtoMapper::toUserResponse).toList();
    }

    @Transactional
    public UserProfileResponse updateUserStatus(UUID adminId, UUID targetUserId, UserStatus newStatus) {
        if (adminId.equals(targetUserId) && newStatus == UserStatus.SUSPENDED) {
            throw new ValidationException("An administrator cannot suspend their own account.");
        }
        User target = userRepo.findById(targetUserId)
                .orElseThrow(() -> new NotFoundException("User not found."));
        User saved = userRepo.save(new User(
                target.id(), target.email(), target.passwordHash(), target.fullName(),
                target.phone(), target.role(), newStatus, target.createdAt(), target.sellerProfile()
        ));
        auditRepo.save(new AuditEntry(
                UUID.randomUUID(), adminId, null, "UPDATE_USER_STATUS", "USER", targetUserId,
                "Changed status to " + newStatus, Instant.now()
        ));
        eventPublisher.publishEvent(new UserStatusChangedEvent(targetUserId, newStatus, adminId));
        return DtoMapper.toUserResponse(saved);
    }

    @Transactional
    public UserProfileResponse updateUserRole(UUID adminId, UUID targetUserId, Role newRole) {
        if (adminId.equals(targetUserId) && newRole != Role.ADMIN) {
            throw new ValidationException("An administrator cannot revoke their own ADMIN role.");
        }
        User target = userRepo.findById(targetUserId)
                .orElseThrow(() -> new NotFoundException("User not found."));
        SellerProfile sp = target.sellerProfile();
        if (newRole == Role.SELLER && sp == null) {
            sp = new SellerProfile(target.id(), target.fullName() + " Agro", "Injibara", "");
        }
        User saved = userRepo.save(new User(
                target.id(), target.email(), target.passwordHash(), target.fullName(),
                target.phone(), newRole, target.status(), target.createdAt(), sp
        ));
        auditRepo.save(new AuditEntry(
                UUID.randomUUID(), adminId, null, "UPDATE_USER_ROLE", "USER", targetUserId,
                "Changed role to " + newRole, Instant.now()
        ));
        return DtoMapper.toUserResponse(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> listProductsByStatus(ProductStatus status, int page, int size) {
        var criteria = new ProductSearchCriteria(null, null, null, null, null, null, status, false);
        PageResponse<Product> res = productRepo.search(criteria, page, size, "createdAt", "desc");
        return new PageResponse<>(
                res.items().stream().map(DtoMapper::toProductResponse).toList(),
                res.page(), res.size(), res.totalElements(), res.totalPages()
        );
    }

    @Transactional
    public ProductResponse moderateProduct(UUID adminId, UUID productId, ProductStatus newStatus) {
        Product existing = productRepo.findById(productId)
                .orElseThrow(() -> new NotFoundException("Product not found."));
        Product updated = productRepo.save(new Product(
                existing.id(), existing.sellerId(), existing.sellerName(), existing.sellerPhone(),
                existing.sellerBusinessName(), existing.sellerLocation(),
                existing.categoryId(), existing.categoryName(),
                existing.name(), existing.description(), existing.price(), existing.quantity(),
                existing.unit(), existing.location(), newStatus, existing.lowStockThreshold(),
                existing.version(), existing.createdAt(), existing.images()
        ));
        auditRepo.save(new AuditEntry(
                UUID.randomUUID(), adminId, null, "MODERATE_PRODUCT", "PRODUCT", productId,
                "Set product '" + existing.name() + "' status to " + newStatus, Instant.now()
        ));
        eventPublisher.publishEvent(new ProductModeratedEvent(productId, existing.sellerId(), existing.name(), newStatus, adminId));
        return DtoMapper.toProductResponse(updated);
    }

    @Transactional(readOnly = true)
    public PageResponse<AuditEntryResponse> listAudit(int page, int size) {
        PageResponse<AuditEntry> res = auditRepo.findAll(page, size);
        return new PageResponse<>(
                res.items().stream().map(DtoMapper::toAuditResponse).toList(),
                res.page(), res.size(), res.totalElements(), res.totalPages()
        );
    }

    @Transactional(readOnly = true)
    public PlatformSummaryResponse summary() {
        return new PlatformSummaryResponse(
                userRepo.countAll(),
                userRepo.countActiveSellers(),
                productRepo.countByStatus(ProductStatus.ACTIVE),
                productRepo.countByStatus(ProductStatus.HIDDEN),
                orderRepo.countAll(),
                orderRepo.countByStatus(OrderStatus.PENDING),
                orderRepo.countByStatus(OrderStatus.COMPLETED)
        );
    }
}
