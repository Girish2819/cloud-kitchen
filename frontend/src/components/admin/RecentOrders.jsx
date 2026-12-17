import { Link } from "react-router-dom";

import {
    ShoppingBag,
    ArrowRight,
    Eye,
} from "lucide-react";

import OrderStatusBadge from "../common/OrderStatusBadge.jsx";
import Loader from "../common/Loader.jsx";

import formatCurrency from "../../utils/formatCurrency.js";

import {
    formatDateTime,
} from "../../utils/formatDate.js";

export default function RecentOrders({
    orders = [],
    loading = false,
}) {
    return (
        <section className="min-w-0 rounded-2xl border border-gray-200 bg-white shadow-sm">

            {/* Header */}

            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 p-5 sm:p-6">

                <div>

                    <div className="flex items-center gap-2">

                        <ShoppingBag
                            size={23}
                            className="text-primary"
                        />

                        <h2 className="text-lg font-bold text-gray-900">
                            Recent Orders
                        </h2>

                    </div>

                    <p className="mt-2 text-sm text-gray-500">
                        Latest customer orders
                    </p>

                </div>

                <Link
                    to="/admin/orders"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
                >
                    View All Orders

                    <ArrowRight size={17} />
                </Link>

            </div>

            {loading ? (

                <div className="p-10">
                    <Loader message="Loading recent orders..." />
                </div>

            ) : orders.length === 0 ? (

                <div className="flex flex-col items-center justify-center gap-3 p-12 text-gray-400">

                    <ShoppingBag size={42} />

                    <p className="text-sm">
                        No orders available yet.
                    </p>

                </div>

            ) : (

                <div className="overflow-x-auto">

                    <table className="w-full min-w-[850px] text-left">

                        <thead className="bg-gray-50">

                            <tr className="text-xs font-semibold uppercase tracking-wide text-gray-500">

                                <th className="px-5 py-4">
                                    Order
                                </th>

                                <th className="px-5 py-4">
                                    Customer
                                </th>

                                <th className="px-5 py-4">
                                    Date
                                </th>

                                <th className="px-5 py-4">
                                    Amount
                                </th>

                                <th className="px-5 py-4">
                                    Status
                                </th>

                                <th className="px-5 py-4">
                                    Action
                                </th>

                            </tr>

                        </thead>

                        <tbody className="divide-y divide-gray-100">

                            {orders.map((order) => (

                                <tr
                                    key={order.id}
                                    className="transition hover:bg-gray-50"
                                >

                                    <td className="px-5 py-4">

                                        <p className="text-sm font-bold text-gray-900">
                                            #{order.id}
                                        </p>

                                        <p
                                            title={order.order_number}
                                            className="mt-1 max-w-36 truncate text-xs text-gray-500"
                                        >
                                            {order.order_number}
                                        </p>

                                    </td>

                                    <td className="px-5 py-4">

                                        <p className="text-sm font-semibold text-gray-900">
                                            {order.customer_name || "Customer"}
                                        </p>

                                        <p className="mt-1 text-xs text-gray-500">
                                            {order.customer_email}
                                        </p>

                                    </td>

                                    <td className="whitespace-nowrap px-5 py-4 text-xs text-gray-600">

                                        {formatDateTime(order.created_at)}

                                    </td>

                                    <td className="whitespace-nowrap px-5 py-4 text-sm font-bold text-gray-900">

                                        {formatCurrency(order.total_amount)}

                                    </td>

                                    <td className="px-5 py-4">

                                        <OrderStatusBadge
                                            status={order.status}
                                        />

                                    </td>

                                    <td className="px-5 py-4">

                                        <Link
                                            to={`/admin/orders/${order.id}`}
                                            aria-label={`View order ${order.id}`}
                                            className="inline-flex rounded-lg bg-primary-light p-2.5 text-primary transition hover:bg-orange-100"
                                        >

                                            <Eye size={18} />

                                        </Link>

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            )}

        </section>
    );
}