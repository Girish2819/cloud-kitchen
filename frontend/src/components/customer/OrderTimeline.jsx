import {
    CheckCircle2,
    Clock,
    ChefHat,
    PackageCheck,
    Truck,
    CircleCheckBig,
    XCircle,
} from "lucide-react";

import {
    ORDER_STATUS_SEQUENCE,
    ORDER_STATUS_CONFIG,
} from "../../utils/constants.js";

import {
    formatDateTime,
} from "../../utils/formatDate.js";

const STATUS_ICONS = {
    pending: Clock,
    confirmed: CheckCircle2,
    preparing: ChefHat,
    ready: PackageCheck,
    out_for_delivery: Truck,
    delivered: CircleCheckBig,
    cancelled: XCircle,
};

export default function OrderTimeline({
    status,
    history = [],
}) {
    const isCancelled = status === "cancelled";

    const historyMap = new Map(
        history.map((entry) => [
            entry.new_status,
            entry,
        ])
    );

    const currentIndex =
        ORDER_STATUS_SEQUENCE.indexOf(status);

    const timelineStatuses = isCancelled
        ? [
            ...ORDER_STATUS_SEQUENCE.filter(
                (step) => historyMap.has(step)
            ),
            "cancelled",
        ]
        : ORDER_STATUS_SEQUENCE;

    return (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">

            <h2 className="text-xl font-bold text-gray-900">
                Order Tracking
            </h2>

            <p className="mt-1 text-sm text-gray-500">
                Follow the progress of your order.
            </p>

            <div className="mt-7">

                {timelineStatuses.map((step, index) => {

                    const entry = historyMap.get(step);

                    const config =
                        ORDER_STATUS_CONFIG[step];

                    const Icon =
                        STATUS_ICONS[step] || Clock;

                    const isCurrent = status === step;

                    const isCompleted =
                        Boolean(entry) ||
                        (!isCancelled &&
                            currentIndex >= index);

                    const isCancelledStep =
                        step === "cancelled";

                    const isLast =
                        index === timelineStatuses.length - 1;

                    return (
                        <div
                            key={step}
                            className="relative flex gap-4"
                        >

                            {/* Connecting line */}

                            {!isLast && (
                                <div
                                    className={`absolute left-[19px] top-10 h-[calc(100%-40px)] w-0.5 ${
                                        isCompleted
                                            ? "bg-green-200"
                                            : "bg-gray-200"
                                    }`}
                                />
                            )}

                            {/* Status icon */}

                            <div
                                className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                                    isCancelledStep
                                        ? "bg-red-100 text-red-600"
                                        : isCurrent
                                            ? "bg-primary text-white ring-4 ring-orange-100"
                                            : isCompleted
                                                ? "bg-green-100 text-green-600"
                                                : "bg-gray-100 text-gray-400"
                                }`}
                            >
                                <Icon size={20} />
                            </div>

                            {/* Status information */}

                            <div className="min-w-0 flex-1 pb-7">

                                <div className="flex flex-wrap items-center gap-2">

                                    <h3
                                        className={`font-bold ${
                                            isCancelledStep
                                                ? "text-red-600"
                                                : isCompleted
                                                    ? "text-gray-900"
                                                    : "text-gray-400"
                                        }`}
                                    >
                                        {config.label}
                                    </h3>

                                    {isCurrent && (
                                        <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-600">
                                            Current Status
                                        </span>
                                    )}

                                </div>

                                <p className="mt-1 text-sm text-gray-500">
                                    {config.description}
                                </p>

                                {entry?.created_at && (
                                    <p className="mt-2 text-xs font-medium text-gray-500">
                                        {formatDateTime(
                                            entry.created_at
                                        )}
                                    </p>
                                )}

                                {entry?.note && (
                                    <p className="mt-2 break-words rounded-lg bg-gray-50 p-2 text-xs text-gray-600">
                                        {entry.note}
                                    </p>
                                )}

                            </div>

                        </div>
                    );
                })}

            </div>

        </section>
    );
}