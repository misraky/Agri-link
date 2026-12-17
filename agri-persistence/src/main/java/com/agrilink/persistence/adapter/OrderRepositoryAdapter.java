package com.agrilink.persistence.adapter;

import com.agrilink.common.dto.ReportDtos.OrdersByStatusRow;
import com.agrilink.common.dto.ReportDtos.SalesReportRow;
import com.agrilink.common.enums.OrderStatus;
import com.agrilink.domain.model.Order;
import com.agrilink.domain.model.OrderItem;
import com.agrilink.domain.model.OrderStatusHistory;
import com.agrilink.domain.port.OrderRepositoryPort;
import com.agrilink.persistence.entity.OrderEntity;
import com.agrilink.persistence.entity.OrderItemEntity;
import com.agrilink.persistence.entity.OrderStatusHistoryEntity;
import com.agrilink.persistence.jpa.OrderJpaRepository;
import com.agrilink.persistence.jpa.OrderStatusHistoryJpaRepository;
import com.agrilink.persistence.jpa.ProductJpaRepository;
import com.agrilink.persistence.jpa.UserJpaRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Transactional
public class OrderRepositoryAdapter implements OrderRepositoryPort {
    private final OrderJpaRepository orderJpa;
    private final OrderStatusHistoryJpaRepository historyJpa;
    private final UserJpaRepository userJpa;
    private final ProductJpaRepository productJpa;

    public OrderRepositoryAdapter(OrderJpaRepository orderJpa,
                                  OrderStatusHistoryJpaRepository historyJpa,
                                  UserJpaRepository userJpa,
                                  ProductJpaRepository productJpa) {
        this.orderJpa = orderJpa;
        this.historyJpa = historyJpa;
        this.userJpa = userJpa;
        this.productJpa = productJpa;
    }

    @Override
    public Optional<Order> findById(UUID id) {
        return orderJpa.findById(id).map(this::toDomain);
    }

    @Override
    public boolean existsBySubmissionToken(String submissionToken) {
        return submissionToken != null && !submissionToken.isBlank() && orderJpa.existsBySubmissionToken(submissionToken);
    }

    @Override
    public Order save(Order order) {
        OrderEntity entity = orderJpa.findById(order.id()).orElseGet(() -> {
            OrderEntity created = new OrderEntity();
            created.setId(order.id());
            created.setBuyer(userJpa.getReferenceById(order.buyerId()));
            created.setSeller(userJpa.getReferenceById(order.sellerId()));
            created.setCreatedAt(order.createdAt());
            created.setSubmissionToken(order.submissionToken());
            for (OrderItem item : order.items()) {
                OrderItemEntity ie = new OrderItemEntity();
                ie.setId(item.id());
                ie.setOrder(created);
                ie.setProduct(productJpa.getReferenceById(item.productId()));
                ie.setQuantity(item.quantity());
                ie.setUnitPrice(item.unitPrice());
                ie.setLineTotal(item.lineTotal());
                created.getItems().add(ie);
            }
            return created;
        });
        entity.setStatus(order.status());
        entity.setTotalAmount(order.totalAmount());
        entity.setNote(order.note());
        entity.setUpdatedAt(order.updatedAt());
        return toDomain(orderJpa.saveAndFlush(entity));
    }

    @Override
    public OrderStatusHistory saveHistory(OrderStatusHistory h) {
        OrderStatusHistoryEntity e = new OrderStatusHistoryEntity();
        e.setId(h.id());
        e.setOrder(orderJpa.getReferenceById(h.orderId()));
        e.setFromStatus(h.fromStatus());
        e.setToStatus(h.toStatus());
        e.setChangedBy(userJpa.getReferenceById(h.changedBy()));
        e.setReason(h.reason());
        e.setChangedAt(h.changedAt());
        OrderStatusHistoryEntity saved = historyJpa.save(e);
        return toHistoryDomain(saved);
    }

    @Override
    public List<OrderStatusHistory> findHistoryByOrderId(UUID orderId) {
        return historyJpa.findByOrderIdOrderByChangedAtAsc(orderId).stream()
                .map(this::toHistoryDomain)
                .toList();
    }

    @Override
    public void deleteById(UUID orderId) {
        historyJpa.deleteByOrderId(orderId);
        orderJpa.findById(orderId).ifPresent(entity -> {
            orderJpa.delete(entity);
            orderJpa.flush();
        });
    }

    @Override
    public List<Order> findByBuyerId(UUID buyerId, OrderStatus status) {
        List<OrderEntity> list = status == null
                ? orderJpa.findByBuyerIdOrderByCreatedAtDesc(buyerId)
                : orderJpa.findByBuyerIdAndStatusOrderByCreatedAtDesc(buyerId, status);
        return list.stream().map(this::toDomain).toList();
    }

    @Override
    public List<Order> findBySellerId(UUID sellerId, OrderStatus status) {
        List<OrderEntity> list = status == null
                ? orderJpa.findBySellerIdOrderByCreatedAtDesc(sellerId)
                : orderJpa.findBySellerIdAndStatusOrderByCreatedAtDesc(sellerId, status);
        return list.stream().map(this::toDomain).toList();
    }

    @Override
    public List<Order> findAll(OrderStatus status) {
        List<OrderEntity> list = status == null
                ? orderJpa.findAllByOrderByCreatedAtDesc()
                : orderJpa.findByStatusOrderByCreatedAtDesc(status);
        return list.stream().map(this::toDomain).toList();
    }

    @Override
    public List<UUID> findActiveOrderIdsBySellerId(UUID sellerId) {
        return orderJpa.findActiveOrderIdsBySellerId(sellerId);
    }

    @Override
    public List<UUID> findActiveOrderIdsByBuyerId(UUID buyerId) {
        return orderJpa.findActiveOrderIdsByBuyerId(buyerId);
    }

    @Override
    public List<SalesReportRow> aggregateSales(UUID sellerIdOrNull, String groupBy, Instant from, Instant to) {
        List<OrderEntity> orders = orderJpa.findForReporting(sellerIdOrNull, from, to).stream()
                .filter(o -> o.getStatus() == OrderStatus.COMPLETED)
                .toList();

        Map<String, SalesAcc> accMap = new LinkedHashMap<>();
        boolean bySeller = "seller".equalsIgnoreCase(groupBy);

        for (OrderEntity o : orders) {
            if (bySeller) {
                String key = o.getSeller().getId().toString();
                String label = o.getSeller().getSellerProfile() != null
                        ? o.getSeller().getSellerProfile().getBusinessName()
                        : o.getSeller().getFullName();
                BigDecimal qty = o.getItems().stream()
                        .map(OrderItemEntity::getQuantity)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                accMap.computeIfAbsent(key, k -> new SalesAcc(key, label))
                        .add(o.getTotalAmount(), qty, o.getId());
            } else {
                for (OrderItemEntity item : o.getItems()) {
                    var cat = item.getProduct().getCategory();
                    String key = cat.getId().toString();
                    accMap.computeIfAbsent(key, k -> new SalesAcc(key, cat.getName()))
                            .add(item.getLineTotal(), item.getQuantity(), o.getId());
                }
            }
        }
        return accMap.values().stream()
                .map(a -> new SalesReportRow(a.key, a.label, a.revenue, a.qty, a.orderIds.size()))
                .toList();
    }

    @Override
    public List<OrdersByStatusRow> aggregateByStatus(UUID sellerIdOrNull, Instant from, Instant to) {
        List<OrderEntity> orders = orderJpa.findForReporting(sellerIdOrNull, from, to);
        Map<OrderStatus, List<OrderEntity>> grouped = new EnumMap<>(OrderStatus.class);
        for (OrderStatus st : OrderStatus.values()) {
            grouped.put(st, new ArrayList<>());
        }
        for (OrderEntity o : orders) {
            grouped.get(o.getStatus()).add(o);
        }
        List<OrdersByStatusRow> rows = new ArrayList<>();
        for (var entry : grouped.entrySet()) {
            BigDecimal sum = entry.getValue().stream()
                    .map(OrderEntity::getTotalAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            rows.add(new OrdersByStatusRow(entry.getKey(), entry.getValue().size(), sum));
        }
        return rows;
    }

    @Override
    public long countAll() {
        return orderJpa.count();
    }

    @Override
    public long countByStatus(OrderStatus status) {
        return orderJpa.countByStatus(status);
    }

    private Order toDomain(OrderEntity e) {
        List<OrderItem> items = e.getItems().stream()
                .map(i -> new OrderItem(
                        i.getId(),
                        i.getProduct().getId(),
                        i.getProduct().getName(),
                        i.getProduct().getUnit(),
                        e.getSeller().getId(),
                        i.getQuantity(),
                        i.getUnitPrice(),
                        i.getLineTotal()
                ))
                .toList();

        return Order.builder(e.getBuyer().getId(), e.getSeller().getId())
                .id(e.getId())
                .buyerName(e.getBuyer().getFullName())
                .sellerName(e.getSeller().getSellerProfile() != null
                        ? e.getSeller().getSellerProfile().getBusinessName()
                        : e.getSeller().getFullName())
                .status(e.getStatus())
                .note(e.getNote())
                .submissionToken(e.getSubmissionToken())
                .version(e.getVersion())
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .items(items)
                .build();
    }

    private OrderStatusHistory toHistoryDomain(OrderStatusHistoryEntity e) {
        return new OrderStatusHistory(
                e.getId(),
                e.getOrder().getId(),
                e.getFromStatus(),
                e.getToStatus(),
                e.getChangedBy().getId(),
                e.getChangedBy().getFullName(),
                e.getReason(),
                e.getChangedAt()
        );
    }

    private static final class SalesAcc {
        final String key;
        final String label;
        BigDecimal revenue = BigDecimal.ZERO;
        BigDecimal qty = BigDecimal.ZERO;
        final Set<UUID> orderIds = new HashSet<>();

        SalesAcc(String key, String label) {
            this.key = key;
            this.label = label;
        }

        void add(BigDecimal rev, BigDecimal q, UUID orderId) {
            this.revenue = this.revenue.add(rev);
            this.qty = this.qty.add(q);
            this.orderIds.add(orderId);
        }
    }
}
