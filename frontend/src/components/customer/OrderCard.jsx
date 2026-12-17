import { Link } from "react-router-dom";

import {
    ShoppingBag,
    CalendarDays,
    MapPin,
    ArrowRight,
    Banknote,
} from "lucide-react";

import OrderStatusBadge
    from "../common/OrderStatusBadge.jsx";

import formatCurrency
    from "../../utils/formatCurrency.js";

import {
    formatDateTime,
} from "../../utils/formatDate.js";

import {
    CANCELLABLE_ORDER_STATUSES,
} from "../../utils/constants.js";

export default function OrderCard({ order }) {

    const address = order.delivery_address;

    const canCancel =
        CANCELLABLE_ORDER_STATUSES.includes(
            order.status
        );

    return (
        <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md">

            {/* Order header */}

            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 bg-gray-50 p-5">

                <div className="flex min-w-0 items-start gap-3">

                    <div className="shrink-0 rounded-xl bg-primary-light p-3 text-primary">

                        <ShoppingBag size={24} />

                    </div>

                    <div className="min-w-0">

                        <p className="text-xs font-medium text-gray-500">

                            Order Number

                        </p>

                        <h3 className="mt-1 break-all font-mono text-sm font-bold text-gray-900">

                            {order.order_number}

                        </h3>

                        <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">

                            <CalendarDays size={14} />

                            {formatDateTime(order.created_at)}

                        </div>

                    </div>

                </div>

                <OrderStatusBadge
                    status={order.status}
                />

            </div>

            {/* Order information */}

            <div className="space-y-5 p-5">

                <div className="grid gap-4 sm:grid-cols-2">

                    <div>

                        <div className="flex items-center gap-2 text-sm text-gray-500">

                            <Banknote size={18} />

                            Total Amount

                        </div>

                        <p className="mt-2 text-2xl font-extrabold text-primary">

                            {formatCurrency(order.total_amount)}

                        </p>

                    </div>

                    {address && (

                        <div>

                            <div className="flex items-center gap-2 text-sm text-gray-500">

                                <MapPin size={18} />

                                Delivery Address

                            </div>

                            <p className="mt-2 text-sm font-semibold text-gray-800">

                                {address.full_name}

                            </p>

                            <p className="mt-1 text-sm text-gray-500">

                                {address.address_line1}

                            </p>

                            <p className="text-sm text-gray-500">

                                {address.city}, {address.state}

                            </p>

                        </div>

                    )}

                </div>

                {/* Cancellation information */}

                {order.status === "cancelled" &&
                    order.cancellation_reason && (

                    <div className="rounded-xl border border-red-100 bg-red-50 p-3">

                        <p className="text-xs font-semibold text-red-700">

                            Cancellation Reason

                        </p>

                        <p className="mt-1 text-sm text-red-600">

                            {order.cancellation_reason}

                        </p>

                    </div>

                )}

                {/* Order actions */}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">

                    <p className="text-xs text-gray-500">

                        {canCancel
                            ? "Cancellation available"
                            : order.status === "delivered"
                                ? "Order completed"
                                : order.status === "cancelled"
                                    ? "Order cancelled"
                                    : "Order in progress"}

                    </p>

                    <Link
                        to={`/orders/${order.id}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
                    >

                        View Details

                        <ArrowRight size={16} />

                    </Link>

                </div>

            </div>

        </article>
    );
}