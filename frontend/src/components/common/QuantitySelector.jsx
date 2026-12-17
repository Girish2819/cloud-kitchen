import { Minus, Plus } from "lucide-react";

export default function QuantitySelector({
    quantity = 1,
    onChange,
    min = 1,
    max = 99,
    disabled = false,
}) {
    return (
        <div className="inline-flex items-center overflow-hidden rounded-xl border border-gray-200 bg-white">

            <button
                type="button"
                aria-label="Decrease quantity"
                disabled={disabled || quantity <= min}
                onClick={() => onChange(quantity - 1)}
                className="flex h-11 w-11 items-center justify-center text-gray-700 transition hover:bg-primary-light hover:text-primary disabled:opacity-40"
            >
                <Minus size={18} />
            </button>

            <span
                aria-live="polite"
                className="flex h-11 min-w-12 items-center justify-center border-x border-gray-200 px-3 font-bold text-gray-900"
            >
                {quantity}
            </span>

            <button
                type="button"
                aria-label="Increase quantity"
                disabled={disabled || quantity >= max}
                onClick={() => onChange(quantity + 1)}
                className="flex h-11 w-11 items-center justify-center text-gray-700 transition hover:bg-primary-light hover:text-primary disabled:opacity-40"
            >
                <Plus size={18} />
            </button>

        </div>
    );
}