import {
    Utensils,
    Receipt,
} from "lucide-react";

import formatCurrency from "../../utils/formatCurrency.js";

function PriceRow({
    label,
    amount,
    discount = false,
}) {
    return (
        <div className="flex justify-between gap-4 text-sm">

            <span className="text-gray-600">
                {label}
            </span>

            <span className={
                discount
                    ? "font-medium text-green-600"
                    : "font-medium text-gray-900"
            }>

                {discount ? "- " : ""}
                {formatCurrency(amount)}

            </span>

        </div>
    );
}

export default function AdminOrderItems({ order }) {

    const items = order.items || [];

    return (
        <div className="grid gap-5 xl:grid-cols-3">

            {/* Ordered food items */}

            <section className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm xl:col-span-2">

                <div className="flex items-center justify-between border-b border-gray-100 p-5">

                    <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">

                        <Utensils
                            size={22}
                            className="text-primary"
                        />

                        Ordered Items

                    </h2>

                    <span className="text-sm text-gray-500">
                        {items.length} items
                    </span>

                </div>

                <div className="overflow-x-auto">

                    <table className="w-full min-w-[500px] text-left">

                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">

                            <tr>
                                <th className="p-4">Food Item</th>
                                <th className="p-4">Unit Price</th>
                                <th className="p-4">Quantity</th>
                                <th className="p-4">Total</th>
                            </tr>

                        </thead>

                        <tbody className="divide-y divide-gray-100">

                            {items.map((item) => (

                                <tr key={item.id}>

                                    <td className="p-4">

                                        <div className="flex items-center gap-3">

                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-primary">

                                                <Utensils size={20} />

                                            </div>

                                            <span className="text-sm font-semibold text-gray-900">
                                                {item.item_name}
                                            </span>

                                        </div>

                                    </td>

                                    <td className="p-4 text-sm">
                                        {formatCurrency(item.unit_price)}
                                    </td>

                                    <td className="p-4 text-sm">
                                        {item.quantity}
                                    </td>

                                    <td className="p-4 text-sm font-bold text-primary">
                                        {formatCurrency(item.total_price)}
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                    {items.length === 0 && (

                        <p className="p-8 text-center text-sm text-gray-500">
                            No order items found.
                        </p>

                    )}

                </div>

            </section>

            {/* Order price summary */}

            <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

                <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">

                    <Receipt
                        size={22}
                        className="text-primary"
                    />

                    Price Summary

                </h2>

                <PriceRow
                    label="Original Subtotal"
                    amount={order.subtotal}
                />

                <PriceRow
                    label="Discount"
                    amount={order.discount_amount}
                    discount
                />

                <PriceRow
                    label="Delivery Fee"
                    amount={order.delivery_fee}
                />

                <PriceRow
                    label="Tax"
                    amount={order.tax_amount}
                />

                <div className="flex justify-between gap-3 border-t border-gray-200 pt-4">

                    <span className="font-bold text-gray-900">
                        Total Amount
                    </span>

                    <span className="text-xl font-extrabold text-primary">
                        {formatCurrency(order.total_amount)}
                    </span>

                </div>

            </section>

        </div>
    );
}