import { PackageOpen } from "lucide-react";

export default function EmptyState({
    icon: Icon = PackageOpen,
    title = "Nothing found",
    description = "There is nothing to display.",
    actionLabel,
    onAction,
}) {
    return (
        <div className="rounded-2xl border border-gray-100 bg-white px-6 py-16 text-center">

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary-light">

                <Icon
                    size={36}
                    className="text-primary"
                />

            </div>

            <h3 className="mt-5 text-xl font-bold text-gray-900">
                {title}
            </h3>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-500">
                {description}
            </p>

            {actionLabel && onAction && (
                <button
                    type="button"
                    onClick={onAction}
                    className="mt-6 rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark"
                >
                    {actionLabel}
                </button>
            )}

        </div>
    );
}