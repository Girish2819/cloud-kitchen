import {
    useState,
    useRef,
} from "react";

import {
    Wallet,
    Banknote,
    CheckCircle2,
    Lock,
} from "lucide-react";

import toast from "react-hot-toast";

import Button from "../common/Button.jsx";
import ConfirmModal from "../common/ConfirmModal.jsx";
import PaymentStatusBadge from "../common/PaymentStatusBadge.jsx";

import {
    confirmCodPayment,
} from "../../services/payment.service.js";

import {
    canConfirmCodPayment,
} from "../../utils/orderTransitions.js";

import {
    PAYMENT_METHOD_LABELS,
} from "../../utils/constants.js";

import formatCurrency from "../../utils/formatCurrency.js";
import formatDateTime from "../../utils/formatDate.js";

export default function AdminOrderPayment({
    order,
    onPaymentUpdated,
    disabled = false,
}) {

    const [confirmationOpen, setConfirmationOpen] =
        useState(false);

    const [submitting, setSubmitting] =
        useState(false);

    const [error, setError] = useState("");

    const submissionRef = useRef(false);

    const payments = order.payments || [];

    const canConfirm = canConfirmCodPayment(order);

    const closeConfirmation = () => {

        if (submissionRef.current) return;

        setConfirmationOpen(false);
        setError("");

    };

    const handleConfirmPayment = async () => {

        if (
            submissionRef.current ||
            !canConfirm ||
            disabled
        ) {
            return;
        }

        submissionRef.current = true;

        setSubmitting(true);
        setError("");

        try {

            const updatedPayment =
                await confirmCodPayment(order.id);

            toast.success(
                "COD payment confirmed successfully."
            );

            setConfirmationOpen(false);

            onPaymentUpdated(updatedPayment);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to confirm COD payment."
            );

        } finally {

            submissionRef.current = false;
            setSubmitting(false);

        }
    };

    return (
        <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">

                <Wallet
                    size={22}
                    className="text-primary"
                />

                Payment Information

            </h2>

            {payments.length === 0 && (

                <p className="text-sm text-gray-500">
                    No payment records found.
                </p>

            )}

            {payments.map((payment) => (

                <div
                    key={payment.id}
                    className="space-y-4 rounded-xl border border-gray-200 p-4"
                >

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <div className="flex items-center gap-3">

                            <div className="rounded-xl bg-green-50 p-3 text-green-600">

                                <Banknote size={24} />

                            </div>

                            <div>

                                <p className="font-semibold text-gray-900">

                                    {PAYMENT_METHOD_LABELS[
                                        payment.payment_method
                                    ] || payment.payment_method}

                                </p>

                                <p className="mt-1 text-xs text-gray-500">
                                    Payment #{payment.id}
                                </p>

                            </div>

                        </div>

                        <PaymentStatusBadge
                            status={payment.payment_status}
                        />

                    </div>

                    <div className="grid grid-cols-2 gap-4">

                        <div>

                            <p className="text-xs text-gray-500">
                                Payment Amount
                            </p>

                            <p className="mt-1 text-xl font-bold text-gray-900">

                                {formatCurrency(payment.amount)}

                            </p>

                        </div>

                        <div>

                            <p className="text-xs text-gray-500">
                                Currency
                            </p>

                            <p className="mt-1 font-semibold">
                                {payment.currency}
                            </p>

                        </div>

                        <div>

                            <p className="text-xs text-gray-500">
                                Created At
                            </p>

                            <p className="mt-1 text-sm">
                                {formatDateTime(payment.created_at)}
                            </p>

                        </div>

                        <div>

                            <p className="text-xs text-gray-500">
                                Paid At
                            </p>

                            <p className="mt-1 text-sm">
                                {formatDateTime(payment.paid_at)}
                            </p>

                        </div>

                    </div>

                    {Number(payment.refunded_amount) > 0 && (

                        <p className="text-sm text-purple-600">

                            Refunded:{" "}
                            {formatCurrency(payment.refunded_amount)}

                        </p>

                    )}

                    {payment.failure_reason && (

                        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">

                            {payment.failure_reason}

                        </div>

                    )}

                </div>

            ))}

            {canConfirm ? (

                <Button
                    onClick={() => {

                        setError("");
                        setConfirmationOpen(true);

                    }}
                    disabled={disabled || submitting}
                    className="w-full"
                >

                    <CheckCircle2 size={19} />

                    Confirm COD Payment

                </Button>

            ) : (

                <div className="flex items-start gap-3 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">

                    <Lock
                        size={18}
                        className="shrink-0"
                    />

                    {order.status === "cancelled"
                        ? "Payment confirmation is unavailable for cancelled orders."
                        : order.status !== "delivered"
                            ? "COD payment can be confirmed after delivery."
                            : "No eligible pending COD payment remains."}

                </div>

            )}

            <ConfirmModal
                isOpen={confirmationOpen}
                title="Confirm Cash Payment?"
                message={`Confirm receipt of ${formatCurrency(order.total_amount)}?`}
                description="Proceed only after the cash payment has actually been collected from the customer."
                confirmLabel="Confirm Payment"
                variant="primary"
                loading={submitting}
                error={error}
                onConfirm={handleConfirmPayment}
                onClose={closeConfirmation}
            />

        </section>
    );
}