import {
    ShoppingBag,
    Truck,
    ShieldCheck,
    UtensilsCrossed,
} from "lucide-react";

import Button from "../common/Button.jsx";

import formatCurrency from "../../utils/formatCurrency.js";

export default function CheckoutSummary({
    items = [],
    totals,
    onPlaceOrder,
    submitting = false,
    disabled = false,
}) {
    return (
        <aside className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm lg:sticky lg:top-28">

            <div className="flex items-center gap-3">

                <ShoppingBag
                    size={24}
                    className="text-primary"
                />

                <h2 className="text-xl font-extrabold text-gray-900">

                    Order Summary

                </h2>

            </div>

            {/* Order items */}

            <div className="mt-6 max-h-80 space-y-4 overflow-y-auto">

                {items.map((item) => (

                    <div
                        key={item.id}
                        className="flex items-center gap-3"
                    >

                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-light">

                            {item.image_url ? (

                                <img
                                    src={item.image_url}
                                    alt={item.name}
                                    className="h-full w-full object-cover"
                                />

                            ) : (

                                <UtensilsCrossed
                                    size={23}
                                    className="text-orange-300"
                                />

                            )}

                        </div>

                        <div className="min-w-0 flex-1">

                            <p className="truncate text-sm font-bold text-gray-900">

                                {item.name}

                            </p>

                            <p className="mt-1 text-xs text-gray-500">

                                Qty: {item.quantity}

                                {" × "}

                                {formatCurrency(
                                    item.selling_price
                                )}

                            </p>

                        </div>

                        <span className="shrink-0 text-sm font-bold">

                            {formatCurrency(item.item_total)}

                        </span>

                    </div>

                ))}

            </div>

            <div className="my-6 border-t border-gray-100" />

            {/* Price breakdown */}

            <div className="space-y-4 text-sm">

                <div className="flex justify-between gap-3">

                    <span className="text-gray-500">
                        Original subtotal
                    </span>

                    <span className="font-semibold">

                        {formatCurrency(
                            totals.original_subtotal
                        )}

                    </span>

                </div>

                <div className="flex justify-between gap-3">

                    <span className="text-gray-500">
                        Item discount
                    </span>

                    <span className="font-semibold text-green-600">

                        -{formatCurrency(
                            totals.discount_amount
                        )}

                    </span>

                </div>

                <div className="flex justify-between gap-3">

                    <span className="text-gray-500">
                        Subtotal
                    </span>

                    <span className="font-semibold">

                        {formatCurrency(totals.subtotal)}

                    </span>

                </div>

                <div className="flex justify-between gap-3">

                    <span className="text-gray-500">
                        Delivery fee
                    </span>

                    {totals.free_delivery ? (

                        <span className="font-bold text-green-600">
                            FREE
                        </span>

                    ) : (

                        <span className="font-semibold">

                            {formatCurrency(
                                totals.delivery_fee
                            )}

                        </span>

                    )}

                </div>

                <div className="flex justify-between gap-3">

                    <span className="text-gray-500">
                        Tax (5%)
                    </span>

                    <span className="font-semibold">

                        {formatCurrency(totals.tax_amount)}

                    </span>

                </div>

            </div>

            {/* Delivery information */}

            {totals.free_delivery && (

                <div className="mt-5 flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-700">

                    <Truck size={19} />

                    Your order qualifies for free delivery!

                </div>

            )}

            <div className="my-6 border-t border-gray-100" />

            {/* Final estimated amount */}

            <div className="flex items-center justify-between gap-3">

                <span className="font-bold text-gray-900">

                    Total Payable

                </span>

                <span className="text-2xl font-extrabold text-primary">

                    {formatCurrency(totals.total_amount)}

                </span>

            </div>

            <p className="mt-2 text-xs text-gray-500">

                Estimated total. Final amount is calculated
                by the server.

            </p>

            {/* Place order button */}

            <Button
                onClick={onPlaceOrder}
                loading={submitting}
                disabled={disabled}
                className="mt-6 w-full py-4 text-base"
            >

                <ShoppingBag size={20} />

                Place Order

            </Button>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-500">

                <ShieldCheck
                    size={17}
                    className="text-green-600"
                />

                Cash on Delivery

            </div>

        </aside>
    );
}