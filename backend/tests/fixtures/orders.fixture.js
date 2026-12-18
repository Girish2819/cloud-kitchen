export const orderFixture = Object.freeze({
    paymentMethod: "cod",
    customerNote: "Please deliver to the main gate",
});

export const expectedOrderTotals = Object.freeze({
    subtotal: 797,
    discountAmount: 150,
    discountedSubtotal: 647,
    deliveryFee: 0,
    taxAmount: 32.35,
    totalAmount: 679.35,
});

export const cancellationFixture = Object.freeze({
    reason: "Customer cancellation integration test",
});