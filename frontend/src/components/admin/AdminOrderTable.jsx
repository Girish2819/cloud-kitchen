import { Link } from "react-router-dom";

import {
    ShoppingBag,
    Eye,
    User,
    Mail,
    Phone,
    CalendarDays,
} from "lucide-react";

import Loader from "../common/Loader.jsx";
import OrderStatusBadge from "../common/OrderStatusBadge.jsx";

import formatCurrency from "../../utils/formatCurrency.js";
import formatDateTime from "../../utils/formatDate.js";

export default function AdminOrderTable({
    orders = [],
    loading = false,
    disabled = false,
}) {
    return (
        <section className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

            <div className="flex items-center justify-between border-b border-gray-100 p-5">

                <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                    <ShoppingBag
                        size={22}
                        className="text-primary"
                    />
                    Customer Orders
                </h2>

                <span className="text-sm text-gray-500">
                    {orders.length} orders
                </span>

            </div>

            {loading ? (

                <div className="p-12">
                    <Loader message="Loading orders..." />
                </div>

            ) : orders.length === 0 ? (

                <div className="flex flex-col items-center gap-3 p-12 text-gray-400">
                    <ShoppingBag size={44} />
                    <p>No orders found.</p>
                </div>

            ) : (

                <div className="overflow-x-auto">

                    <table className="w-full min-w-[1050px] text-left">

                        <thead className="bg-gray-50">

                            <tr className="text-xs font-semibold uppercase tracking-wide text-gray-500">

                                <th className="px-5 py-4">
                                    Order Information
                                </th>

                                <th className="px-5 py-4">
                                    Customer
                                </th>

                                <th className="px-5 py-4">
                                    Order Date
                                </th>

                                <th className="px-5 py-4">
                                    Amount
                                </th>

                                <th className="px-5 py-4">
                                    Status
                                </th>

                                <th className="px-5 py-4">
                                    Actions
                                </th>

                            </tr>

                        </thead>

                        <tbody className="divide-y divide-gray-100">

                            {orders.map((order) => (

                                <tr
                                    key={order.id}
                                    className="transition hover:bg-gray-50"
                                >

                                    {/* Order information */}

                                    <td className="px-5 py-4">

                                        <p className="font-bold text-gray-900">
                                            Order #{order.id}
                                        </p>

                                        <p
                                            title={order.order_number}
                                            className="mt-1 max-w-52 truncate text-xs text-gray-500"
                                        >
                                            {order.order_number}
                                        </p>

                                    </td>

                                    {/* Customer information */}

                                    <td className="px-5 py-4">

                                        <div className="space-y-1.5">

                                            <p className="flex items-center gap-2 text-sm font-semibold text-gray-900">

                                                <User size={15} />

                                                {order.customer_name ||
                                                    "Customer"}

                                            </p>

                                            {order.customer_email && (

                                                <p className="flex items-center gap-2 text-xs text-gray-500">

                                                    <Mail size={14} />

                                                    {order.customer_email}

                                                </p>

                                            )}

                                            {order.customer_phone && (

                                                <p className="flex items-center gap-2 text-xs text-gray-500">

                                                    <Phone size={14} />

                                                    {order.customer_phone}

                                                </p>

                                            )}

                                        </div>

                                    </td>

                                    {/* Order date */}

                                    <td className="whitespace-nowrap px-5 py-4">

                                        <div className="flex items-center gap-2 text-sm text-gray-600">

                                            <CalendarDays size={16} />

                                            {formatDateTime(
                                                order.created_at
                                            )}

                                        </div>

                                    </td>

                                    {/* Amount */}

                                    <td className="whitespace-nowrap px-5 py-4">

                                        <p className="font-bold text-primary">

                                            {formatCurrency(
                                                order.total_amount
                                            )}

                                        </p>

                                    </td>

                                    {/* Status */}

                                    <td className="px-5 py-4">

                                        <OrderStatusBadge
                                            status={order.status}
                                        />

                                    </td>

                                    {/* Actions */}

                                    <td className="px-5 py-4">

                                        {disabled ? (

                                            <span className="inline-flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-400">

                                                <Eye size={17} />

                                                View Details

                                            </span>

                                        ) : (

                                            <Link
                                                to={`/admin/orders/${order.id}`}
                                                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-600 transition hover:bg-blue-100"
                                            >

                                                <Eye size={17} />

                                                View Details

                                            </Link>

                                        )}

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