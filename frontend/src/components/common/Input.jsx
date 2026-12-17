import { useId } from "react";

export default function Input({
    label,
    error,
    icon: Icon,
    className = "",
    id,
    ...props
}) {
    const generatedId = useId();

    const inputId = id || generatedId;

    return (
        <div className="w-full">

            {label && (
                <label
                    htmlFor={inputId}
                    className="mb-2 block text-sm font-medium text-gray-700"
                >
                    {label}
                </label>
            )}

            <div className="relative">

                {Icon && (
                    <Icon
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                )}

                <input
                    {...props}
                    id={inputId}
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                        error ? `${inputId}-error` : undefined
                    }
                    className={`
                        w-full rounded-xl border bg-white
                        px-4 py-3 text-sm outline-none
                        transition placeholder:text-gray-400
                        focus:ring-2 focus:ring-orange-100
                        ${Icon ? "pl-11" : ""}
                        ${
                            error
                                ? "border-red-500"
                                : "border-gray-200 focus:border-primary"
                        }
                        ${className}
                    `}
                />

            </div>

            {error && (
                <p
                    id={`${inputId}-error`}
                    className="mt-1 text-xs text-red-600"
                >
                    {error}
                </p>
            )}

        </div>
    );
}