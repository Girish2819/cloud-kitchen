import {
    Clock,
    CheckCircle2,
    ChefHat,
    PackageCheck,
    Truck,
    CircleCheckBig,
    XCircle,
    CircleHelp,
} from "lucide-react";

import {
    ORDER_STATUS_CONFIG,
} from "../../utils/constants.js";

const STATUS_ICONS = {
    pending: Clock,
    confirmed: CheckCircle2,
    preparing: ChefHat,
    ready: PackageCheck,
    out_for_delivery: Truck,
    delivered: CircleCheckBig,
    cancelled: XCircle,
};

export default function OrderStatusBadge({
    status,
    showIcon = true,
    className = "",
}) {
    const config = ORDER_STATUS_CONFIG[status] || {
        label: "Unknown",
        className: "bg-gray-100 text-gray-700",
    };

    const Icon = STATUS_ICONS[status] || CircleHelp;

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
                />
            )}

            {config.label}
        </span>
    );
}