package com.agrilink.backend.api.controller;

import com.agrilink.backend.application.service.OrderService;
import com.agrilink.backend.infrastructure.UserPrincipal;
import com.agrilink.common.dto.OrderDtos.*;
import com.agrilink.common.enums.OrderStatus;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
public class OrderController {
    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PreAuthorize("hasRole('BUYER')")
    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(@AuthenticationPrincipal UserPrincipal principal,
                                                    @Valid @RequestBody PlaceOrderRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.placeOrder(principal.id(), request));
    }

    @GetMapping
    public List<OrderResponse> list(@AuthenticationPrincipal UserPrincipal principal,
                                    @RequestParam(required = false) OrderStatus status) {
        return orderService.listOrders(principal.id(), principal.role(), status);
    }

    @GetMapping("/{id}")
    public OrderResponse get(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        return orderService.getOrder(principal.id(), principal.role(), id);
    }

    @GetMapping("/{id}/history")
    public List<OrderStatusHistoryResponse> history(@AuthenticationPrincipal UserPrincipal principal,
                                                    @PathVariable UUID id) {
        return orderService.getHistory(principal.id(), principal.role(), id);
    }

    @PatchMapping("/{id}/status")
    public OrderResponse transition(@AuthenticationPrincipal UserPrincipal principal,
                                    @PathVariable UUID id,
                                    @Valid @RequestBody TransitionOrderRequest request) {
        return orderService.transitionStatus(principal.id(), principal.role(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        orderService.deleteOrder(principal.id(), principal.role(), id);
    }
}
