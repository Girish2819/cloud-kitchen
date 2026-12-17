import {
    useState,
    useRef,
} from "react";

import {
    AlertCircle,
    ArrowRight,
    Save,
} from "lucide-react";

import toast from "react-hot-toast";

import Modal from "../common/Modal.jsx";
import Button from "../common/Button.jsx";
import OrderStatusBadge from "../common/OrderStatusBadge.jsx";

import {
    getOrderActions,
    canTransitionTo,
} from "../../utils/orderTransitions.js";

import {
    updateOrderStatus,
} from "../../services/order.service.js";

export default function OrderStatusUpdateModal({
    order,
    onClose,
    onUpdated,
}) {

    const actions = getOrderActions(order.status);

    const [nextStatus, setNextStatus] = useState(
        actions[0]?.value || ""
    );

    const [note, setNote] = useState("");

    const [error, setError] = useState("");

    const [submitting, setSubmitting] =
        useState(false);

    const submissionRef = useRef(false);

    const isCancellation =
        nextStatus === "cancelled";

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (submissionRef.current) return;

        if (!canTransitionTo(order.status, nextStatus)) {

            setError("Invalid order status transition.");
            return;

        }

        const cleanNote = note.trim();

        if (isCancellation && cleanNote.length < 3) {

            setError("Please enter a cancellation reason.");
            return;

        }

        if (cleanNote.length > 500) {

            setError("Note cannot exceed 500 characters.");
            return;

        }

        submissionRef.current = true;

        setSubmitting(true);
        setError("");

        try {

            const updatedOrder = await updateOrderStatus(
                order.id,
                nextStatus,
                cleanNote || undefined
            );

            toast.success(
                "Order status updated successfully."
            );

            onUpdated(updatedOrder);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to update order status."
            );

        } finally {

            submissionRef.current = false;
            setSubmitting(false);

        }
    };

    return (
        <Modal
            isOpen
            onClose={onClose}
            title="Update Order Status"
            size="md"
            closeDisabled={submitting}
        >

            <form
                onSubmit={handleSubmit}
                className="space-y-5"
            >

                <div className="rounded-xl bg-gray-50 p-4">

                    <p className="mb-2 text-sm text-gray-500">
                        Current Order Status
                    </p>

                    <OrderStatusBadge
                        status={order.status}
                    />

                </div>

                {error && (

                    <div
                        role="alert"
                        className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                    >

                        <AlertCircle
                            size={19}
                            className="shrink-0"
                        />

                        {error}

                    </div>

                )}

                <fieldset
                    disabled={submitting}
                    className="space-y-3"
                >

                    <legend className="mb-3 text-sm font-semibold text-gray-900">
                        Select Next Action
                    </legend>

                    {actions.map((action) => (

                        <label
                            key={action.value}
                            className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${
                                nextStatus === action.value
                                    ? "border-primary bg-orange-50"
                                    : "border-gray-200"
                            }`}
                        >

                            <input
                                type="radio"
                                name="nextStatus"
                                value={action.value}
                                checked={nextStatus === action.value}
                                onChange={() => {

                                    setNextStatus(action.value);
                                    setError("");

                                }}
                                className="accent-orange-500"
                            />

                            <span className={`flex-1 text-sm font-semibold ${
                                action.destructive
                                    ? "text-red-600"
                                    : "text-gray-900"
                            }`}>

                                {action.label}

                            </span>

                            <ArrowRight size={17} />

                        </label>

                    ))}

                </fieldset>

                {isCancellation && (

                    <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">

                        Cancelling this order is permanent.
                        Pending payments will be marked as failed.

                    </div>

                )}

                <div>

                    <label
                        htmlFor="status-note"
                        className="mb-2 block text-sm font-semibold text-gray-700"
                    >

                        {isCancellation
                            ? "Cancellation Reason *"
                            : "Additional Note (Optional)"}

                    </label>

                    <textarea
                        id="status-note"
                        value={note}
                        onChange={(event) =>
                            setNote(event.target.value)
                        }
                        required={isCancellation}
                        maxLength={500}
                        rows={4}
                        disabled={submitting}
                        placeholder="Enter order update notes..."
                        className="w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-primary"
                    />

                    <p className="mt-1 text-right text-xs text-gray-400">
                        {note.length}/500
                    </p>

                </div>

                <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">

                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={submitting}
                    >
                        Close
                    </Button>

                    <Button
                        type="submit"
                        variant={
                            isCancellation
                                ? "danger"
                                : "primary"
                        }
                        loading={submitting}
                        disabled={actions.length === 0}
                    >

                        <Save size={17} />

                        Update Status

                    </Button>

                </div>

            </form>

        </Modal>
    );
}