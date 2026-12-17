import {
    House,
    Briefcase,
    MapPin,
    Phone,
    Pencil,
    Trash2,
    CheckCircle2,
    Star,
} from "lucide-react";

const addressIcons = {
    home: House,
    office: Briefcase,
    other: MapPin,
};

export default function AddressCard({
    address,
    onEdit,
    onDelete,
    onSetDefault,
    disabled = false,
    selectable = false,
    selected = false,
    onSelect,
}) {
    const Icon = addressIcons[address.label] || MapPin;

    return (
        <article
            className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                selected
                    ? "border-primary ring-1 ring-primary"
                    : "border-gray-200"
            }`}
        >
            {/* Address header */}

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="flex items-center gap-3">

                    <div className="rounded-xl bg-primary-light p-3 text-primary">
                        <Icon size={22} />
                    </div>

                    <h3 className="font-bold capitalize text-gray-900">
                        {address.label}
                    </h3>

                </div>

                {address.is_default && (
                    <span className="flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                        <CheckCircle2 size={14} />
                        Default
                    </span>
                )}

            </div>

            {/* Customer details */}

            <div className="mt-5 space-y-2">

                <p className="font-bold text-gray-900">
                    {address.full_name}
                </p>

                <p className="text-sm leading-relaxed text-gray-600">
                    {address.address_line1}

                    {address.address_line2 && (
                        <>, {address.address_line2}</>
                    )}
                </p>

                {address.landmark && (
                    <p className="text-sm text-gray-600">
                        Landmark: {address.landmark}
                    </p>
                )}

                <p className="text-sm text-gray-600">
                    {address.city}, {address.state} - {address.pincode}
                </p>

                <div className="flex items-center gap-2 pt-2 text-sm text-gray-600">
                    <Phone size={15} />
                    {address.phone}
                </div>

            </div>

            {/* Checkout selection */}

            {selectable && (
                <button
                    type="button"
                    disabled={disabled}
                    aria-pressed={selected}
                    onClick={() => onSelect?.(address.id)}
                    className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold disabled:opacity-50 ${
                        selected
                            ? "border-primary bg-primary-light text-primary"
                            : "border-gray-200 text-gray-700 hover:border-primary"
                    }`}
                >
                    {selected && <CheckCircle2 size={18} />}

                    {selected
                        ? "Selected Address"
                        : "Deliver Here"}
                </button>
            )}

            {/* Address actions */}

            {(onEdit || onDelete || onSetDefault) && (

                <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4">

                    {onEdit && (
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onEdit(address)}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-primary-light disabled:opacity-50"
                        >
                            <Pencil size={16} />
                            Edit
                        </button>
                    )}

                    {onDelete && (
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onDelete(address)}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                            <Trash2 size={16} />
                            Delete
                        </button>
                    )}

                    {!address.is_default && onSetDefault && (
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onSetDefault(address.id)}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                        >
                            <Star size={16} />
                            Set Default
                        </button>
                    )}

                </div>

            )}

        </article>
    );
}