import { Link } from "react-router-dom";

import {
    Eye,
    Wallet,
    ExternalLink,
    LoaderCircle,
} from "lucide-react";

import PaymentStatusBadge
    from "../common/PaymentStatusBadge.jsx";

import OrderStatusBadge
    from "../common/OrderStatusBadge.jsx";

import formatCurrency
    from "../../utils/formatCurrency.js";

import { formatDateTime }
    from "../../utils/formatDate.js";

import { PAYMENT_METHOD_LABELS }
    from "../../utils/constants.js";


export default function AdminPaymentTable({

    payments = [],
    loading = false,
    disabled = false,
    onViewDetails,

}) {

    if (loading) {

        return (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white">

                <LoaderCircle
                    size={32}
                    className="animate-spin text-orange-500"
                />

                <p className="mt-3 text-sm text-gray-500">
                    Loading payments...
                </p>

            </div>
        );

    }


    if (payments.length === 0) {

        return (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white p-8 text-center">

                <div className="rounded-full bg-orange-50 p-5">

                    <Wallet
                        size={36}
                        className="text-orange-500"
                    />

                </div>

                <h3 className="mt-4 text-lg font-semibold text-gray-900">
                    No payments found
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                    Try changing your search or payment filters.
                </p>

            </div>
        );

    }


    return (

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

            <div className="overflow-x-auto">

                <table className="w-full min-w-[1150px] text-left text-sm">

                    <thead className="border-b border-gray-200 bg-gray-50">

                        <tr>

                            {[
                                "Payment ID",
                                "Customer",
                                "Order",
                                "Method",
                                "Amount",
                                "Payment Status",
                                "Date",
                                "Actions",
                            ].map((heading) => (

                                <th
                                    key={heading}
                                    scope="col"
                                    className="whitespace-nowrap px-5 py-4 font-semibold text-gray-600"
                                >
                                    {heading}
                                </th>

                            ))}

                        </tr>

                    </thead>


                    <tbody className="divide-y divide-gray-100">

                        {payments.map((payment) => (

                            <tr
                                key={payment.id}
                                className="transition-colors hover:bg-gray-50"
                            >

                                {/* Payment ID */}

                                <td className="px-5 py-4">

                                    <p className="font-semibold text-gray-900">
                                        #{payment.id}
                                    </p>

                                    <p className="mt-1 text-xs text-gray-500">
                                        {payment.currency || "INR"}
                                    </p>

                                </td>


                                {/* Customer */}

                                <td className="px-5 py-4">

                                    <p className="font-medium text-gray-900">
                                        {payment.customer_name || "Unknown customer"}
                                    </p>

                                    <p className="mt-1 text-xs text-gray-500">
                                        {payment.customer_email || "—"}
                                    </p>

                                </td>


                                {/* Order information */}

                                <td className="px-5 py-4">

                                    <Link
                                        to={`/admin/orders/${payment.order_id}`}
                                        className="inline-flex items-center gap-1 font-medium text-orange-600 hover:text-orange-700"
                                    >

                                        Order #{payment.order_id}

                                        <ExternalLink size={12} />

                                    </Link>

                                    <div className="mt-2">

                                        <OrderStatusBadge
                                            status={payment.order_status}
                                        />

                                    </div>

                                </td>


                                {/* Payment method */}

                                <td className="px-5 py-4">

                                    <span className="whitespace-nowrap rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700">

                                        {PAYMENT_METHOD_LABELS[
                                            payment.payment_method
                                        ] || payment.payment_method}

                                    </span>

                                </td>


                                {/* Amount */}

                                <td className="whitespace-nowrap px-5 py-4">

                                    <p className="font-bold text-gray-900">

                                        {formatCurrency(payment.amount)}

                                    </p>

                                    {Number(payment.refunded_amount) > 0 && (

                                        <p className="mt-1 text-xs text-red-500">

                                            Refunded:{" "}
                                            {formatCurrency(
                                                payment.refunded_amount
                                            )}

                                        </p>

                                    )}

                                </td>


                                {/* Payment status */}

                                <td className="px-5 py-4">

                                    <PaymentStatusBadge
                                        status={payment.payment_status}
                                    />

                                </td>


                                {/* Date */}

                                <td className="whitespace-nowrap px-5 py-4">

                                    <p className="text-xs text-gray-700">

                                        {formatDateTime(
                                            payment.created_at
                                        )}

                                    </p>

                                    {payment.paid_at && (

                                        <p className="mt-1 text-xs text-green-600">

                                            Paid:{" "}
                                            {formatDateTime(
                                                payment.paid_at
                                            )}

                                        </p>

                                    )}

                                </td>


                                {/* Actions */}

                                <td className="px-5 py-4">

                                    <button
                                        type="button"
                                        disabled={disabled}
                                        onClick={() =>
                                            onViewDetails?.(payment)
                                        }
                                        className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                                    >

                                        <Eye size={15} />

                                        View Details

                                    </button>

                                </td>

                            </tr>

                        ))}

                    </tbody>

                </table>

            </div>

        </div>

    );

}