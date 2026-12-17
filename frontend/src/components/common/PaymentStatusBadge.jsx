import {
    Clock,
    CheckCircle2,
    XCircle,
    LoaderCircle,
    RotateCcw,
    CircleHelp,
} from "lucide-react";

import {
    PAYMENT_STATUS_CONFIG,
} from "../../utils/constants.js";

const PAYMENT_ICONS = {
    pending: Clock,
    processing: LoaderCircle,
    paid: CheckCircle2,
    failed: XCircle,
    refunded: RotateCcw,
    partially_refunded: RotateCcw,
};

export default function PaymentStatusBadge({
    status,
    showIcon = true,
    className = "",
}) {
    const config = PAYMENT_STATUS_CONFIG[status] || {
        label: "Unknown",
        className: "bg-gray-100 text-gray-700",
    };

    const Icon = PAYMENT_ICONS[status] || CircleHelp;

    return (
        <span
            className={`
                inline-flex items-center gap-1.5
                rounded-full px-3 py-1.5
                text-xs font-semibold
                whitespace-nowrap
                ${config.className}
                ${className}
            `}
        >
            {showIcon && (
                <Icon
                    size={14}
                    aria-hidden="true"
                    className={
                        status === "processing"
                            ? "animate-spin"
                            : ""
                    }
                />
            )}

            {config.label}
        </span>
    );
}