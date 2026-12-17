import { Link } from "react-router-dom";

import {
    Wallet,
    User,
    Receipt,
    CalendarDays,
    ExternalLink,
    AlertCircle,
} from "lucide-react";

import Modal from "../common/Modal.jsx";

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


function DetailRow({ label, children }) {

    return (

        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-100 py-3 last:border-0">

            <span className="text-sm text-gray-500">

                {label}

            </span>

            <div className="max-w-full break-all text-right text-sm font-medium text-gray-900">

                {children ?? "—"}

            </div>

        </div>

    );

}


function DetailSection({

    title,
    icon: Icon,
    children,

}) {

    return (

        <section className="rounded-xl border border-gray-200 p-4">

            <div className="mb-2 flex items-center gap-2">

                <Icon
                    size={18}
                    className="text-orange-500"
                />

                <h3 className="font-semibold text-gray-900">

                    {title}

                </h3>

            </div>

            {children}

        </section>

    );

}


export default function PaymentDetailsModal({

    payment,
    onClose,

}) {

    if (!payment) {

        return null;

    }


    return (

        <Modal
            isOpen={Boolean(payment)}
            onClose={onClose}
            title={`Payment #${payment.id}`}
            size="lg"
        >

            <div className="space-y-5">

                {/* Payment amount summary */}

                <div className="rounded-2xl bg-orange-50 p-6 text-center">

                    <Wallet
                        size={32}
                        className="mx-auto text-orange-500"
                    />

                    <p className="mt-3 text-sm text-gray-600">

                        Payment Amount

                    </p>

                    <h2 className="mt-1 text-3xl font-bold text-gray-900">

                        {formatCurrency(payment.amount)}

                    </h2>

                    <div className="mt-3 flex justify-center">

                        <PaymentStatusBadge
                            status={payment.payment_status}
                        />

                    </div>

                </div>


                {/* Customer information */}

                <DetailSection
                    title="Customer Information"
                    icon={User}
                >

                    <DetailRow label="Customer ID">

                        #{payment.customer_id || "—"}

                    </DetailRow>

                    <DetailRow label="Name">

                        {payment.customer_name || "—"}

                    </DetailRow>

                    <DetailRow label="Email">

                        {payment.customer_email || "—"}

                    </DetailRow>

                    <DetailRow label="Phone">

                        {payment.customer_phone || "—"}

                    </DetailRow>

                </DetailSection>


                {/* Order information */}

                <DetailSection
                    title="Order Information"
                    icon={Receipt}
                >

                    <DetailRow label="Order ID">

                        #{payment.order_id}

                    </DetailRow>

                    <DetailRow label="Order Number">

                        {payment.order_number || "—"}

                    </DetailRow>

                    <DetailRow label="Order Status">

                        <OrderStatusBadge
                            status={payment.order_status}
                        />

                    </DetailRow>

                    <DetailRow label="Order Total">

                        {formatCurrency(
                            payment.order_total_amount
                        )}

                    </DetailRow>

                </DetailSection>


                {/* Payment information */}

                <DetailSection
                    title="Payment Information"
                    icon={Wallet}
                >

                    <DetailRow label="Payment Method">

                        {PAYMENT_METHOD_LABELS[
                            payment.payment_method
                        ] || payment.payment_method}

                    </DetailRow>

                    <DetailRow label="Currency">

                        {payment.currency || "INR"}

                    </DetailRow>

                    <DetailRow label="Payment Status">

                        <PaymentStatusBadge
                            status={payment.payment_status}
                        />

                    </DetailRow>

                    <DetailRow label="Refunded Amount">

                        {formatCurrency(
                            payment.refunded_amount || 0
                        )}

                    </DetailRow>

                    <DetailRow label="Payment Gateway">

                        {payment.payment_gateway || "Not applicable"}

                    </DetailRow>

                    <DetailRow label="Transaction ID">

                        {payment.transaction_id || "Not available"}

                    </DetailRow>

                    {payment.gateway_order_id && (

                        <DetailRow label="Gateway Order ID">

                            {payment.gateway_order_id}

                        </DetailRow>

                    )}

                    {payment.gateway_payment_id && (

                        <DetailRow label="Gateway Payment ID">

                            {payment.gateway_payment_id}

                        </DetailRow>

                    )}

                </DetailSection>


                {/* Payment dates */}

                <DetailSection
                    title="Payment Timeline"
                    icon={CalendarDays}
                >

                    <DetailRow label="Created At">

                        {formatDateTime(
                            payment.created_at
                        )}

                    </DetailRow>

                    <DetailRow label="Last Updated">

                        {formatDateTime(
                            payment.updated_at
                        )}

                    </DetailRow>

                    <DetailRow label="Paid At">

                        {payment.paid_at
                            ? formatDateTime(payment.paid_at)
                            : "Not paid"}

                    </DetailRow>

                    <DetailRow label="Refunded At">

                        {payment.refunded_at
                            ? formatDateTime(payment.refunded_at)
                            : "Not refunded"}

                    </DetailRow>

                </DetailSection>


                {/* Failure reason */}

                {payment.failure_reason && (

                    <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">

                        <AlertCircle
                            size={20}
                            className="mt-0.5 shrink-0 text-red-600"
                        />

                        <div>

                            <p className="font-semibold text-red-700">

                                Payment Failure Reason

                            </p>

                            <p className="mt-1 text-sm text-red-600">

                                {payment.failure_reason}

                            </p>

                        </div>

                    </div>

                )}


                {/* Actions */}

                <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-4">

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >

                        Close

                    </button>

                    <Link
                        to={`/admin/orders/${payment.order_id}`}
                        onClick={onClose}
                        className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
                    >

                        View Order

                        <ExternalLink size={16} />

                    </Link>

                </div>

            </div>

        </Modal>

    );

}