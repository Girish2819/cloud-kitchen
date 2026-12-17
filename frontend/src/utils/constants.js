export const ORDER_STATUS = {
    PENDING: "pending",
    CONFIRMED: "confirmed",
    PREPARING: "preparing",
    READY: "ready",
    OUT_FOR_DELIVERY: "out_for_delivery",
    DELIVERED: "delivered",
    CANCELLED: "cancelled",
};

export const ORDER_STATUS_CONFIG = {
    pending: {
        label: "Pending",
        description: "Your order has been received.",
        className: "bg-yellow-100 text-yellow-800",
    },

    confirmed: {
        label: "Confirmed",
        description: "The kitchen has accepted your order.",
        className: "bg-blue-100 text-blue-800",
    },

    preparing: {
        label: "Preparing",
        description: "Your food is being prepared.",
        className: "bg-orange-100 text-orange-800",
    },

    ready: {
        label: "Ready",
        description: "Your food is ready for dispatch.",
        className: "bg-purple-100 text-purple-800",
    },

    out_for_delivery: {
        label: "Out for Delivery",
        description: "Your order is on its way.",
        className: "bg-indigo-100 text-indigo-800",
    },

    delivered: {
        label: "Delivered",
        description: "Your order has been delivered.",
        className: "bg-green-100 text-green-800",
    },

    cancelled: {
        label: "Cancelled",
        description: "Your order has been cancelled.",
        className: "bg-red-100 text-red-800",
    },
};

export const ORDER_STATUS_SEQUENCE = [
    ORDER_STATUS.PENDING,
    ORDER_STATUS.CONFIRMED,
    ORDER_STATUS.PREPARING,
    ORDER_STATUS.READY,
    ORDER_STATUS.OUT_FOR_DELIVERY,
    ORDER_STATUS.DELIVERED,
];

export const CANCELLABLE_ORDER_STATUSES = [
    ORDER_STATUS.PENDING,
    ORDER_STATUS.CONFIRMED,
];

export const TERMINAL_ORDER_STATUSES = [
    ORDER_STATUS.DELIVERED,
    ORDER_STATUS.CANCELLED,
];

export const ORDER_STATUS_FILTERS = [
    { value: "", label: "All Orders" },

    ...Object.entries(ORDER_STATUS_CONFIG).map(
        ([value, config]) => ({
            value,
            label: config.label,
        })
    ),
];

export const PAYMENT_STATUS_CONFIG = {
    pending: {
        label: "Pending",
        className: "bg-yellow-100 text-yellow-800",
    },

    processing: {
        label: "Processing",
        className: "bg-blue-100 text-blue-800",
    },

    paid: {
        label: "Paid",
        className: "bg-green-100 text-green-800",
    },

    failed: {
        label: "Failed",
        className: "bg-red-100 text-red-800",
    },

    refunded: {
        label: "Refunded",
        className: "bg-purple-100 text-purple-800",
    },

    partially_refunded: {
        label: "Partially Refunded",
        className: "bg-indigo-100 text-indigo-800",
    },
};

export const PAYMENT_METHOD_LABELS = {
    cod: "Cash on Delivery",
    upi: "UPI",
    card: "Credit / Debit Card",
    net_banking: "Net Banking",
};

export const ORDER_REFRESH_INTERVAL = 15000;