import { Link } from "react-router-dom";

import {
    Banknote,
    CreditCard,
    Smartphone,
    Landmark,
    CalendarDays,
    ArrowRight,
    Receipt,
    AlertCircle,
} from "lucide-react";

import PaymentStatusBadge
    from "../common/PaymentStatusBadge.jsx";

import formatCurrency
    from "../../utils/formatCurrency.js";

import {
    formatDateTime,
} from "../../utils/formatDate.js";

import {
    PAYMENT_METHOD_LABELS,
} from "../../utils/constants.js";

const PAYMENT_METHOD_ICONS = {
    cod: Banknote,
    upi: Smartphone,
    card: CreditCard,
    net_banking: Landmark,
};

export default function PaymentCard({ payment }) {

    const Icon =
        PAYMENT_METHOD_ICONS[payment.payment_method]
        || CreditCard;

    const isFailed =
        payment.payment_status === "failed";

    const isCancelled =
        payment.order_status === "cancelled";

    return (
        <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md">

            {/* Payment header */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 bg-gray-50 p-5">

                <div className="flex items-center gap-3">

                    <div className="rounded-xl bg-primary-light p-3 text-primary">

                        <Icon size={24} />

                    </div>

                    <div>

                        <h3 className="font-bold text-gray-900">

                            {PAYMENT_METHOD_LABELS[
                                payment.payment_method
                            ] || payment.payment_method}

                        </h3>

                        <p className="mt-1 text-xs text-gray-500">

                            Payment #{payment.id}

                        </p>

                    </div>

                </div>

                <PaymentStatusBadge
                    status={payment.payment_status}
                />

            </div>

            {/* Payment information */}

            <div className="space-y-5 p-5">

                <div>

                    <p className="text-sm text-gray-500">

                        Payment Amount

                    </p>

                    <p className="mt-1 text-3xl font-extrabold text-primary">

                        {formatCurrency(payment.amount)}

                    </p>

                    {Number(payment.refunded_amount) > 0 && (

                        <p className="mt-2 text-sm font-medium text-green-600">

                            Refunded:{" "}
                            {formatCurrency(
                                payment.refunded_amount
                            )}

                        </p>

                    )}

                </div>

                {/* Order reference */}

                <div className="flex items-start gap-3">

                    <Receipt
                        size={19}
                        className="mt-1 shrink-0 text-gray-400"
                    />

                    <div className="min-w-0">

                        <p className="text-xs text-gray-500">

                            Order Number

                        </p>

                        <p className="mt-1 break-all font-mono text-sm font-semibold text-gray-800">

                            {payment.order_number ||
                                `Order #${payment.order_id}`}

                        </p>

                    </div>

                </div>

                {/* Payment date */}

                <div className="flex items-start gap-3">

                    <CalendarDays
                        size={19}
                        className="mt-1 shrink-0 text-gray-400"
                    />

                    <div>

                        <p className="text-xs text-gray-500">

                            {payment.paid_at
                                ? "Paid On"
                                : "Created On"}

                        </p>

                        <p className="mt-1 text-sm font-medium text-gray-800">

                            {formatDateTime(
                                payment.paid_at ||
                                payment.created_at
                            )}

                        </p>

                    </div>

                </div>

                {/* Transaction reference */}

                {payment.transaction_id && (

                    <div className="rounded-lg bg-gray-50 p-3">

                        <p className="text-xs text-gray-500">

                            Transaction ID

                        </p>

                        <p className="mt-1 break-all font-mono text-sm">

                            {payment.transaction_id}

                        </p>

                    </div>

                )}

                {/* Failed payment information */}

                {isFailed && (

                    <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-red-700">

                        <AlertCircle
                            size={18}
                            className="shrink-0"
                        />

                        <div>

                            <p className="text-sm font-semibold">

                                {isCancelled
                                    ? "Order Cancelled"
                                    : "Payment Failed"}

                            </p>

                            <p className="mt-1 text-xs">

                                {payment.failure_reason ||
                                    "Payment was not completed."}

                            </p>

                        </div>

                    </div>

                )}

                {/* View associated order */}

                <div className="border-t border-gray-100 pt-4">

                    <Link
                        to={`/orders/${payment.order_id}`}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-primary px-4 py-3 text-sm font-semibold text-primary transition hover:bg-primary-light"
                    >

                        View Order Details

                        <ArrowRight size={17} />

                    </Link>

                </div>

            </div>

        </article>
    );
}