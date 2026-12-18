// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import CheckoutSummary from "../src/components/customer/CheckoutSummary.jsx";
import calculateCheckoutTotals from "../src/utils/calculateCheckoutTotals.js";
import formatCurrency from "../src/utils/formatCurrency.js";

afterEach(cleanup);

it("renders estimated checkout totals and submits only when enabled", () => {
    const totals = calculateCheckoutTotals({
        original_subtotal: "600.00",
        total_discount: "100.00",
        subtotal: "500.00",
    });
    const placeOrder = vi.fn();
    const { rerender } = render(
        <CheckoutSummary totals={totals} onPlaceOrder={placeOrder} disabled />,
    );

    const button = screen.getByRole("button", { name: "Place Order" });
    expect(screen.getByText(formatCurrency("525.00"))).toBeTruthy();
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(placeOrder).not.toHaveBeenCalled();

    rerender(<CheckoutSummary totals={totals} onPlaceOrder={placeOrder} />);
    fireEvent.click(button);
    expect(placeOrder).toHaveBeenCalledOnce();

    rerender(<CheckoutSummary totals={totals} onPlaceOrder={placeOrder} submitting />);
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(placeOrder).toHaveBeenCalledOnce();
});
