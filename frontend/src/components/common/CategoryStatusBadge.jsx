import {
    CheckCircle2,
    XCircle,
} from "lucide-react";

export default function CategoryStatusBadge({
    isActive,
    showIcon = true,
    className = "",
}) {

    const active = isActive === true;

    const Icon = active
        ? CheckCircle2
        : XCircle;

    return (
        <span
            className={`
                inline-flex items-center gap-1.5
                whitespace-nowrap rounded-full
                px-3 py-1.5 text-xs font-semibold
                ${
                    active
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                }
                ${className}
            `}
        >

            {showIcon && (
                <Icon
                    size={14}
                    aria-hidden="true"
                />
            )}

            {active ? "Active" : "Inactive"}

        </span>
    );
}