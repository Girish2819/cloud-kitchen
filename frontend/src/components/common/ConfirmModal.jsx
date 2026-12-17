import { AlertTriangle } from "lucide-react";

import Modal from "./Modal.jsx";
import Button from "./Button.jsx";

export default function ConfirmModal({
    isOpen,
    title = "Confirm Action",
    message,
    description,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    variant = "danger",
    loading = false,
    error = "",
    onConfirm,
    onClose,
}) {

    const isDanger = variant === "danger";

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            size="sm"
            closeDisabled={loading}
        >

            <div className="space-y-5">

                <div className="flex items-start gap-4">

                    <div
                        className={`shrink-0 rounded-full p-3 ${
                            isDanger
                                ? "bg-red-100 text-red-600"
                                : "bg-orange-100 text-orange-600"
                        }`}
                    >
                        <AlertTriangle size={25} />
                    </div>

                    <div>

                        <p className="font-semibold leading-relaxed text-gray-900">
                            {message}
                        </p>

                        {description && (

                            <p className="mt-2 text-sm leading-relaxed text-gray-500">
                                {description}
                            </p>

                        )}

                    </div>

                </div>

                {error && (

                    <div
                        role="alert"
                        className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
                    >
                        {error}
                    </div>

                )}

                <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5">

                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={loading}
                    >
                        {cancelLabel}
                    </Button>

                    <Button
                        variant={variant}
                        onClick={onConfirm}
                        loading={loading}
                    >
                        {confirmLabel}
                    </Button>

                </div>

            </div>

        </Modal>
    );
}