const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

export default function formatCurrency(amount) {
    const value = Number(amount);

    if (!Number.isFinite(value)) {
        return "—";
    }

    return currencyFormatter.format(value);
}