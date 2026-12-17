const DELIVERY_FEE = 4000n;
const FREE_DELIVERY_THRESHOLD = 50000n;
const TAX_PERCENTAGE = 5n;

// Convert rupees into paise.

const toPaise = (value) => {
    const amount = String(value ?? "0");

    if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
        throw new Error("Invalid monetary amount.");
    }

    const [whole, fraction = ""] = amount.split(".");

    return (
        BigInt(whole) * 100n +
        BigInt(fraction.padEnd(2, "0"))
    );
};

// Convert paise into rupees.

const toRupees = (value) => {
    const whole = value / 100n;
    const fraction = value % 100n;

    return `${whole}.${fraction
        .toString()
        .padStart(2, "0")}`;
};

// Calculate estimated checkout totals.

export default function calculateCheckoutTotals(
    cartTotals
) {
    const originalSubtotal = toPaise(
        cartTotals.original_subtotal
    );

    const discountAmount = toPaise(
        cartTotals.total_discount
    );

    const subtotal = toPaise(
        cartTotals.subtotal
    );

    if (originalSubtotal - discountAmount !== subtotal) {
        throw new Error("Invalid cart totals.");
    }

    const deliveryFee =
        subtotal === 0n ||
        subtotal >= FREE_DELIVERY_THRESHOLD
            ? 0n
            : DELIVERY_FEE;

    const taxAmount =
        (subtotal * TAX_PERCENTAGE + 50n) / 100n;

    const totalAmount =
        subtotal + deliveryFee + taxAmount;

    const remainingForFreeDelivery =
        subtotal >= FREE_DELIVERY_THRESHOLD
            ? 0n
            : FREE_DELIVERY_THRESHOLD - subtotal;

    return {
        original_subtotal: toRupees(originalSubtotal),
        discount_amount: toRupees(discountAmount),
        subtotal: toRupees(subtotal),
        delivery_fee: toRupees(deliveryFee),
        tax_amount: toRupees(taxAmount),
        total_amount: toRupees(totalAmount),
        remaining_for_free_delivery: toRupees(
            remainingForFreeDelivery
        ),
        free_delivery:
            subtotal >= FREE_DELIVERY_THRESHOLD,
    };
}