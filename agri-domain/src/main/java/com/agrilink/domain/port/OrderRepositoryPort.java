package com.agrilink.domain.port;

import com.agrilink.common.dto.ReportDtos.OrdersByStatusRow;
import com.agrilink.common.dto.ReportDtos.SalesReportRow;
import com.agrilink.common.enums.OrderStatus;
import com.agrilink.domain.model.Order;
import com.agrilink.domain.model.OrderStatusHistory;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OrderRepositoryPort {
    Optional<Order> findById(UUID id);
    boolean existsBySubmissionToken(String submissionToken);
    Order save(Order order);
    OrderStatusHistory saveHistory(OrderStatusHistory history);
    List<OrderStatusHistory> findHistoryByOrderId(UUID orderId);
    void deleteById(UUID orderId);
    List<Order> findByBuyerId(UUID buyerId, OrderStatus status);
    List<Order> findBySellerId(UUID sellerId, OrderStatus status);
    List<Order> findAll(OrderStatus status);
    List<UUID> findActiveOrderIdsBySellerId(UUID sellerId);
    List<UUID> findActiveOrderIdsByBuyerId(UUID buyerId);
    List<SalesReportRow> aggregateSales(UUID sellerIdOrNull, String groupBy, Instant from, Instant to);
    List<OrdersByStatusRow> aggregateByStatus(UUID sellerIdOrNull, Instant from, Instant to);
    long countAll();
    long countByStatus(OrderStatus status);
}
