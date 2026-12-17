import {
    ORDER_STATUS,
    ORDER_STATUS_CONFIG,
} from "./constants.js";

// ==============================
// Allowed order transitions
// ==============================

export const ORDER_TRANSITIONS = Object.freeze({

    [ORDER_STATUS.PENDING]: Object.freeze([
        ORDER_STATUS.CONFIRMED,
        ORDER_STATUS.CANCELLED,
    ]),

    [ORDER_STATUS.CONFIRMED]: Object.freeze([
        ORDER_STATUS.PREPARING,
        ORDER_STATUS.CANCELLED,
    ]),

    [ORDER_STATUS.PREPARING]: Object.freeze([
        ORDER_STATUS.READY,
    ]),

    [ORDER_STATUS.READY]: Object.freeze([
        ORDER_STATUS.OUT_FOR_DELIVERY,
    ]),

    [ORDER_STATUS.OUT_FOR_DELIVERY]: Object.freeze([
        ORDER_STATUS.DELIVERED,
    ]),

    [ORDER_STATUS.DELIVERED]: Object.freeze([]),

    [ORDER_STATUS.CANCELLED]: Object.freeze([]),
});

// ==============================
// Action labels
// ==============================

export const ORDER_ACTION_LABELS = Object.freeze({

    [ORDER_STATUS.CONFIRMED]:
        "Confirm Order",

    [ORDER_STATUS.PREPARING]:
        "Start Preparing",

    [ORDER_STATUS.READY]:
        "Mark as Ready",

    [ORDER_STATUS.OUT_FOR_DELIVERY]:
        "Dispatch Order",

    [ORDER_STATUS.DELIVERED]:
        "Mark as Delivered",

    [ORDER_STATUS.CANCELLED]:
        "Cancel Order",
});

// ==============================
// Get allowed next statuses
// ==============================

export function getAllowedNextStatuses(status) {

    return [
        ...(ORDER_TRANSITIONS[status] || []),
    ];
}

// ==============================
// Check valid transition
// ==============================

export function canTransitionTo(
    currentStatus,
    nextStatus
) {

    return getAllowedNextStatuses(
        currentStatus
    ).includes(nextStatus);
}

// ==============================
// Get available order actions
// ==============================

export function getOrderActions(status) {

    return getAllowedNextStatuses(status).map(
        (nextStatus) => ({

            value: nextStatus,

            label:
                ORDER_ACTION_LABELS[nextStatus] ||
                ORDER_STATUS_CONFIG[nextStatus]?.label ||
                nextStatus,

            destructive:
                nextStatus === ORDER_STATUS.CANCELLED,

        })
    );
}

// ==============================
// Check terminal order
// ==============================

export function isTerminalOrder(status) {

    return [
        ORDER_STATUS.DELIVERED,
        ORDER_STATUS.CANCELLED,
    ].includes(status);
}

// ==============================
// Check COD payment confirmation
// ==============================

export function canConfirmCodPayment(order) {

    if (
        !order ||
        order.status !== ORDER_STATUS.DELIVERED
    ) {
        return false;
    }

    const payments = Array.isArray(order.payments)
        ? order.payments
        : [];

    const codPayments = payments.filter(
        (payment) =>
            payment.payment_method === "cod"
    );

    return (
        codPayments.length === 1 &&
        codPayments[0].payment_status === "pending"
    );
}