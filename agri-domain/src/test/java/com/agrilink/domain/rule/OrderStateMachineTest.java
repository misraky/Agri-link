package com.agrilink.domain.rule;

import com.agrilink.common.enums.OrderStatus;
import com.agrilink.common.enums.Role;
import com.agrilink.domain.exception.ForbiddenException;
import com.agrilink.domain.exception.InvalidTransitionException;
import com.agrilink.domain.exception.ValidationException;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class OrderStateMachineTest {

    @Test
    void sellerCanAcceptPendingOrder() {
        assertDoesNotThrow(() ->
                OrderStateMachine.validateTransition(OrderStatus.PENDING, OrderStatus.ACCEPTED, Role.SELLER, null));
    }

    @Test
    void sellerRejectRequiresReasonAndOnlyAcceptReservesStock() {
        assertThrows(ValidationException.class, () ->
                OrderStateMachine.validateTransition(OrderStatus.PENDING, OrderStatus.REJECTED, Role.SELLER, "  "));
        assertDoesNotThrow(() ->
                OrderStateMachine.validateTransition(OrderStatus.PENDING, OrderStatus.REJECTED, Role.SELLER, "Out of grade A stock"));
        assertTrue(OrderStateMachine.reservesStockOnAccept(OrderStatus.PENDING, OrderStatus.ACCEPTED));
        assertFalse(OrderStateMachine.reservesStockOnAccept(OrderStatus.CANCELLED, OrderStatus.PENDING));
        assertTrue(OrderStateMachine.restoresStock(OrderStatus.ACCEPTED, OrderStatus.CANCELLED));
        assertFalse(OrderStateMachine.restoresStock(OrderStatus.PENDING, OrderStatus.REJECTED));
        assertFalse(OrderStateMachine.restoresStock(OrderStatus.PENDING, OrderStatus.CANCELLED));
        assertFalse(OrderStateMachine.restoresStock(OrderStatus.ACCEPTED, OrderStatus.COMPLETED));
    }

    @Test
    void sellerCannotCompletePendingOrderDirectly() {
        assertThrows(InvalidTransitionException.class, () ->
                OrderStateMachine.validateTransition(OrderStatus.PENDING, OrderStatus.COMPLETED, Role.SELLER, null));
    }

    @Test
    void buyerCanCancelPendingButNotAcceptedOrder() {
        assertDoesNotThrow(() ->
                OrderStateMachine.validateTransition(OrderStatus.PENDING, OrderStatus.CANCELLED, Role.BUYER, "Changed mind"));
        assertThrows(ForbiddenException.class, () ->
                OrderStateMachine.validateTransition(OrderStatus.ACCEPTED, OrderStatus.CANCELLED, Role.BUYER, "Too late"));
    }

    @Test
    void adminCanCancelAcceptedOrderWithReason() {
        assertThrows(ValidationException.class, () ->
                OrderStateMachine.validateTransition(OrderStatus.ACCEPTED, OrderStatus.CANCELLED, Role.ADMIN, ""));
        assertDoesNotThrow(() ->
                OrderStateMachine.validateTransition(OrderStatus.ACCEPTED, OrderStatus.CANCELLED, Role.ADMIN, "Policy violation"));
    }

    @Test
    void terminalStatesRejectAllTransitions() {
        for (OrderStatus terminal : new OrderStatus[]{OrderStatus.REJECTED, OrderStatus.COMPLETED}) {
            assertThrows(InvalidTransitionException.class, () ->
                    OrderStateMachine.validateTransition(terminal, OrderStatus.ACCEPTED, Role.SELLER, "x"));
        }
        assertThrows(InvalidTransitionException.class, () ->
                OrderStateMachine.validateTransition(OrderStatus.CANCELLED, OrderStatus.ACCEPTED, Role.SELLER, "x"));
    }

    @Test
    void onlyBuyerCanRecoverCancelledOrderToPending() {
        assertDoesNotThrow(() ->
                OrderStateMachine.validateTransition(OrderStatus.CANCELLED, OrderStatus.PENDING, Role.BUYER, "Accidentally cancelled"));
        assertThrows(ForbiddenException.class, () ->
                OrderStateMachine.validateTransition(OrderStatus.CANCELLED, OrderStatus.PENDING, Role.SELLER, null));
        assertThrows(ForbiddenException.class, () ->
                OrderStateMachine.validateTransition(OrderStatus.CANCELLED, OrderStatus.PENDING, Role.ADMIN, null));
    }
}
