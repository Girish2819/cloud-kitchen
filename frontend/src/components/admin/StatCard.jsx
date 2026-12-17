import { Activity } from "lucide-react";

const COLOR_VARIANTS = {
    orange: {
        icon: "bg-orange-100 text-orange-600",
        value: "text-orange-600",
    },
    green: {
        icon: "bg-green-100 text-green-600",
        value: "text-green-600",
    },
    blue: {
        icon: "bg-blue-100 text-blue-600",
        value: "text-blue-600",
    },
    purple: {
        icon: "bg-purple-100 text-purple-600",
        value: "text-purple-600",
    },
    red: {
        icon: "bg-red-100 text-red-600",
        value: "text-red-600",
    },
    yellow: {
        icon: "bg-yellow-100 text-yellow-600",
        value: "text-yellow-600",
    },
    gray: {
        icon: "bg-gray-100 text-gray-600",
        value: "text-gray-900",
    },
};

export default function StatCard({
    title,
    value,
    icon: Icon = Activity,
    description,
    color = "orange",
    loading = false,
}) {
    const variant =
        COLOR_VARIANTS[color] ||
        COLOR_VARIANTS.gray;

    return (
        <article
            aria-busy={loading}
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md"
        >
            <div className="mb-4 flex items-start justify-between gap-3">

                <div
                    className={`rounded-xl p-3 ${variant.icon}`}
                >
                    <Icon
                        size={25}
                        aria-hidden="true"
                    />
                </div>

            </div>

            <p className="text-sm font-medium text-gray-500">
                {title}
            </p>

            {loading ? (
                <div className="mt-3 h-8 w-28 animate-pulse rounded-lg bg-gray-200" />
            ) : (
                <p
                    className={`mt-2 break-words text-2xl font-extrabold sm:text-3xl ${variant.value}`}
                >
                    {value ?? "—"}
                </p>
            )}

            {description && (
                <p className="mt-3 text-xs leading-relaxed text-gray-500">
                    {description}
                </p>
            )}

        </article>
    );
}