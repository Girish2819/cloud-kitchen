import AppError from "./AppError.js";


const DELIVERY_FEE = 4000n;
const FREE_DELIVERY_THRESHOLD = 50000n;
const TAX_PERCENTAGE = 5n;


// Convert decimal currency to integer paise
const toPaise = (value) => {
    const amount = String(value);

    if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
        throw new AppError(
            "Invalid monetary amount",
            400
        );
    }

    const [whole, fraction = ""] =
        amount.split(".");

    return (
        BigInt(whole) * 100n +
        BigInt(fraction.padEnd(2, "0"))
    );
};


// Convert integer paise to decimal currency
const formatMoney = (value) => {
    return `${value / 100n}.${String(
        value % 100n
    ).padStart(2, "0")}`;
};


// Calculate order totals
const calculateOrderTotals = (items) => {
    if (!Array.isArray(items) || items.length === 0) {
        throw new AppError("Cart is empty", 400);
    }

    let subtotal = 0n;
    let discountAmount = 0n;

    for (const item of items) {
        if (
            !Number.isInteger(item.quantity) ||
            item.quantity < 1 ||
            item.quantity > 99
        ) {
            throw new AppError(
                "Invalid item quantity",
                400
            );
        }

        const originalPrice = toPaise(item.price);

        const sellingPrice = toPaise(
            item.selling_price
        );

        if (
            sellingPrice <= 0n ||
            sellingPrice > originalPrice
        ) {
            throw new AppError(
                "Invalid menu item price",
                400
            );
        }

        const quantity = BigInt(item.quantity);

        subtotal += originalPrice * quantity;

        discountAmount +=
            (originalPrice - sellingPrice) *
            quantity;
    }

    const discountedSubtotal =
        subtotal - discountAmount;

    const deliveryFee =
        discountedSubtotal >= FREE_DELIVERY_THRESHOLD
            ? 0n
            : DELIVERY_FEE;

    // Round tax to the nearest paise
    const taxAmount =
        (discountedSubtotal * TAX_PERCENTAGE + 50n)
        / 100n;

    const totalAmount =
        subtotal +
        deliveryFee +
        taxAmount -
        discountAmount;

    // Respect PostgreSQL NUMERIC column limits
    const maxOrderAmount = 999999999999n;
    const maxAdjustment = 9999999999n;

    if (
        subtotal > maxOrderAmount ||
        totalAmount > maxOrderAmount ||
        discountAmount > maxAdjustment ||
        taxAmount > maxAdjustment
    ) {
        throw new AppError(
            "Order amount exceeds supported limit",
            400
        );
    }

    return {
        subtotal: formatMoney(subtotal),

        discount_amount:
            formatMoney(discountAmount),

        discounted_subtotal:
            formatMoney(discountedSubtotal),

        delivery_fee:
            formatMoney(deliveryFee),

        tax_amount:
            formatMoney(taxAmount),

        total_amount:
            formatMoney(totalAmount),
    };
};

export default calculateOrderTotals;