export const deliveryStatuses = Object.freeze([
    "confirmed",
    "preparing",
    "ready",
    "out_for_delivery",
    "delivered",
]);

export const expectedStatusHistory = Object.freeze([
    "pending",
    ...deliveryStatuses,
]);

export const paymentFixture = Object.freeze({
    paymentMethod: "cod",
    currency: "INR",
    expectedAmount: 679.35,
});

export const adminCancellationFixture = Object.freeze({
    status: "cancelled",
    note: "Order cancelled by kitchen admin",
});