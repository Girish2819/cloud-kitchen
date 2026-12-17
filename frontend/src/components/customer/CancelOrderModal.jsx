import {
    useState,
    useRef,
} from "react";

import {
    AlertTriangle,
} from "lucide-react";

import toast from "react-hot-toast";

import Modal from "../common/Modal.jsx";
import Button from "../common/Button.jsx";

import {
    cancelOrder,
} from "../../services/order.service.js";

import {
    CANCELLABLE_ORDER_STATUSES,
} from "../../utils/constants.js";

const CANCELLATION_REASONS = [
    "Ordered by mistake",
    "Changed my mind",
    "Incorrect delivery address",
    "Ordered the wrong food",
    "Need to change my order",
    "Other",
];

export default function CancelOrderModal({
    order,
    onClose,
    onCancelled,
}) {
    const [selectedReason, setSelectedReason] =
        useState("");

    const [customReason, setCustomReason] =
        useState("");

    const [submitting, setSubmitting] =
        useState(false);

    const [error, setError] =
        useState("");

    const submissionRef = useRef(false);

    const canCancel =
        CANCELLABLE_ORDER_STATUSES.includes(
            order.status
        );

    const reason =
        selectedReason === "Other"
            ? customReason.trim()
            : selectedReason;

    const isValidReason =
        reason.length >= 3 &&
        reason.length <= 500;

    const handleClose = () => {
        if (!submissionRef.current) {
            onClose();
        }
    };

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (submissionRef.current) return;

        setError("");

        if (!canCancel) {
            setError(
                "This order can no longer be cancelled."
            );
            return;
        }

        if (!isValidReason) {
            setError(
                "Please provide a valid cancellation reason."
            );
            return;
        }

        submissionRef.current = true;
        setSubmitting(true);

        try {

            const cancelledOrder =
                await cancelOrder(
                    order.id,
                    reason
                );

            toast.success(
                "Order cancelled successfully."
            );

            onCancelled(cancelledOrder);

        } catch (err) {

            const message =
                err.response?.data?.message ||
                "Unable to confirm cancellation. Refresh your order details before retrying.";

            setError(message);
            toast.error(message);

        } finally {

            submissionRef.current = false;
            setSubmitting(false);

        }
    };

    return (
        <Modal
            isOpen={true}
            onClose={handleClose}
            title="Cancel Order"
            size="md"
            closeDisabled={submitting}
        >

            <form
                onSubmit={handleSubmit}
                className="space-y-5"
            >

                {/* Cancellation warning */}

                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">

                    <AlertTriangle
                        size={24}
                        className="shrink-0 text-red-600"
                    />

                    <div>

                        <h3 className="font-bold text-red-700">
                            Are you sure?
                        </h3>

                        <p className="mt-1 text-sm text-red-600">
                            Once cancelled, this order
                            cannot be restored.
                        </p>

                    </div>

                </div>

                {/* Order number */}

                <div className="rounded-xl bg-gray-50 p-4">

                    <p className="text-xs text-gray-500">
                        Order Number
                    </p>

                    <p className="mt-1 break-all font-mono text-sm font-semibold text-gray-900">
                        {order.order_number}
                    </p>

                </div>

                {!canCancel && (
                    <p className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
                        Your order status has changed.
                        Cancellation is no longer available.
                    </p>
                )}

                {/* Cancellation reasons */}

                <fieldset disabled={submitting || !canCancel}>

                    <legend className="mb-3 text-sm font-semibold text-gray-700">
                        Why are you cancelling your order?
                    </legend>

                    <div className="space-y-2">

                        {CANCELLATION_REASONS.map(
                            (option) => (

                                <label
                                    key={option}
                                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${
                                        selectedReason === option
                                            ? "border-primary bg-orange-50"
                                            : "border-gray-200 hover:bg-gray-50"
                                    }`}
                                >

                                    <input
                                        type="radio"
                                        name="cancellationReason"
                                        value={option}
                                        checked={
                                            selectedReason === option
                                        }
                                        onChange={() => {
                                            setSelectedReason(option);
                                            setError("");
                                        }}
                                        className="accent-orange-500"
                                    />

                                    {option}

                                </label>

                            )
                        )}

                    </div>

                </fieldset>

                {/* Custom reason */}

                {selectedReason === "Other" && (

                    <div>

                        <label
                            htmlFor="customReason"
                            className="mb-2 block text-sm font-semibold text-gray-700"
                        >
                            Please specify your reason
                        </label>

                        <textarea
                            id="customReason"
                            value={customReason}
                            onChange={(event) => {
                                setCustomReason(
                                    event.target.value
                                );
                                setError("");
                            }}
                            maxLength={500}
                            rows={4}
                            disabled={submitting || !canCancel}
                            placeholder="Enter cancellation reason..."
                            className="w-full resize-none rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-orange-100"
                        />

                        <p className="mt-1 text-right text-xs text-gray-500">
                            {customReason.length}/500
                        </p>

                    </div>

                )}

                {error && (

                    <p
                        role="alert"
                        className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                    >
                        {error}
                    </p>

                )}

                {/* Action buttons */}

                <div className="grid gap-3 sm:grid-cols-2">

                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleClose}
                        disabled={submitting}
                    >
                        Keep Order
                    </Button>

                    <Button
                        type="submit"
                        variant="danger"
                        loading={submitting}
                        disabled={
                            !isValidReason ||
                            !canCancel ||
                            submitting
                        }
                    >
                        Confirm Cancellation
                    </Button>

                </div>

            </form>

        </Modal>
    );
}