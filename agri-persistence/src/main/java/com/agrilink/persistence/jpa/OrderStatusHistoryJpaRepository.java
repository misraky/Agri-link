package com.agrilink.persistence.jpa;

import com.agrilink.persistence.entity.OrderStatusHistoryEntity;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderStatusHistoryJpaRepository extends JpaRepository<OrderStatusHistoryEntity, UUID> {
    List<OrderStatusHistoryEntity> findByOrderIdOrderByChangedAtAsc(UUID orderId);

    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM OrderStatusHistoryEntity h WHERE h.order.id = :orderId")
    void deleteByOrderId(@Param("orderId") UUID orderId);
}
