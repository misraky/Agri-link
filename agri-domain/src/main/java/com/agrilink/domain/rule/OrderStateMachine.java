package com.agrilink.domain.rule;

import com.agrilink.common.enums.OrderStatus;
import com.agrilink.common.enums.Role;
import com.agrilink.domain.exception.ForbiddenException;
import com.agrilink.domain.exception.InvalidTransitionException;
import com.agrilink.domain.exception.ValidationException;

/**
 * Encapsulates the explicit order lifecycle state machine and role transition rules.
 */
public final class OrderStateMachine {

    private OrderStateMachine() {}

    public static void validateTransition(OrderStatus current, OrderStatus target, Role actorRole, String reason) {
        if (current == null || target == null || actorRole == null) {
            throw new ValidationException("Order transition parameters must not be null.");
        }
        if (current == OrderStatus.REJECTED || current == OrderStatus.COMPLETED) {
            throw new InvalidTransitionException("Order is already in terminal state " + current + ".");
        }
        switch (current) {
            case PENDING -> validateFromPending(target, actorRole, reason);
            case ACCEPTED -> validateFromAccepted(target, actorRole, reason);
            case CANCELLED -> validateFromCancelled(target, actorRole);
            default -> throw new InvalidTransitionException("Unsupported state transition from " + current + " to " + target);
        }
    }

    private static void validateFromPending(OrderStatus target, Role actorRole, String reason) {
        switch (target) {
            case ACCEPTED -> {
                if (actorRole != Role.SELLER) {
                    throw new ForbiddenException("Only the seller may accept a pending order.");
                }
            }
            case REJECTED -> {
                if (actorRole != Role.SELLER) {
                    throw new ForbiddenException("Only the seller may reject a pending order.");
                }
                if (reason == null || reason.isBlank()) {
                    throw new ValidationException("A reason is required when rejecting an order.");
                }
            }
            case CANCELLED -> {
                if (actorRole != Role.BUYER && actorRole != Role.ADMIN) {
                    throw new ForbiddenException("Only the buyer or an administrator may cancel a pending order.");
                }
            }
            default -> throw new InvalidTransitionException("Cannot transition directly from PENDING to " + target + ".");
        }
    }

    private static void validateFromAccepted(OrderStatus target, Role actorRole, String reason) {
        switch (target) {
            case COMPLETED -> {
                if (actorRole != Role.SELLER) {
                    throw new ForbiddenException("Only the seller may mark an accepted order as completed.");
                }
            }
            case CANCELLED -> {
                if (actorRole != Role.ADMIN) {
                    throw new ForbiddenException("Only an administrator may cancel an accepted order.");
                }
                if (reason == null || reason.isBlank()) {
                    throw new ValidationException("A reason is required when an administrator cancels an accepted order.");
                }
            }
            default -> throw new InvalidTransitionException("Cannot transition from ACCEPTED to " + target + ".");
        }
    }

    private static void validateFromCancelled(OrderStatus target, Role actorRole) {
        if (target != OrderStatus.PENDING) {
            throw new InvalidTransitionException("Cancelled orders can only be recovered to PENDING.");
        }
        if (actorRole != Role.BUYER) {
            throw new ForbiddenException("Only the buyer may recover a cancelled order.");
        }
    }

    public static boolean reservesStockOnAccept(OrderStatus current, OrderStatus target) {
        return current == OrderStatus.PENDING && target == OrderStatus.ACCEPTED;
    }

    public static boolean restoresStock(OrderStatus current, OrderStatus target) {
        return current == OrderStatus.ACCEPTED && target == OrderStatus.CANCELLED;
    }

    public static boolean recoversCancelledOrder(OrderStatus current, OrderStatus target) {
        return current == OrderStatus.CANCELLED && target == OrderStatus.PENDING;
    }
}
