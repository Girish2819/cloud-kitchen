import { LoaderCircle } from "lucide-react";

export default function Button({
    children,
    type = "button",
    variant = "primary",
    loading = false,
    disabled = false,
    className = "",
    ...props
}) {
    const variants = {
        primary:
            "bg-primary text-white hover:bg-primary-dark",

        secondary:
            "bg-gray-100 text-gray-700 hover:bg-gray-200",

        outline:
            "border border-primary text-primary hover:bg-primary-light",

        danger:
            "bg-red-600 text-white hover:bg-red-700",
    };

    return (
        <button
            {...props}
            type={type}
            disabled={disabled || loading}
            aria-busy={loading}
            className={`
                inline-flex items-center justify-center gap-2
                rounded-xl px-5 py-3 font-semibold
                transition duration-200
                focus-visible:outline-2
                focus-visible:outline-offset-2
                focus-visible:outline-primary
                disabled:opacity-60
                ${variants[variant] || variants.primary}
                ${className}
            `}
        >
            {loading && (
                <LoaderCircle
                    size={20}
                    className="animate-spin"
                />
            )}

            {children}
        </button>
    );
}