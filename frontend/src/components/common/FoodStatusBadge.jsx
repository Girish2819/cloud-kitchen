import {
    Leaf,
    Drumstick,
    CheckCircle2,
    XCircle,
    Star,
} from "lucide-react";

function Badge({
    icon: Icon,
    label,
    color,
    className = "",
}) {

    return (
        <span
            className={`
                inline-flex items-center gap-1.5
                whitespace-nowrap rounded-full
                px-3 py-1.5 text-xs font-semibold
                ${color}
                ${className}
            `}
        >

            <Icon
                size={14}
                aria-hidden="true"
            />

            {label}

        </span>
    );
}

// ==============================
// Vegetarian badge
// ==============================

export function FoodTypeBadge({
    isVeg,
    className = "",
}) {

    return (
        <Badge
            icon={isVeg ? Leaf : Drumstick}
            label={
                isVeg
                    ? "Vegetarian"
                    : "Non-Vegetarian"
            }
            color={
                isVeg
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
            }
            className={className}
        />
    );
}

// ==============================
// Availability badge
// ==============================

export function AvailabilityBadge({
    isAvailable,
    className = "",
}) {

    return (
        <Badge
            icon={
                isAvailable
                    ? CheckCircle2
                    : XCircle
            }
            label={
                isAvailable
                    ? "Available"
                    : "Unavailable"
            }
            color={
                isAvailable
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
            }
            className={className}
        />
    );
}

// ==============================
// Featured badge
// ==============================

export function FeaturedBadge({
    isFeatured,
    className = "",
}) {

    return (
        <Badge
            icon={Star}
            label={
                isFeatured
                    ? "Featured"
                    : "Not Featured"
            }
            color={
                isFeatured
                    ? "bg-yellow-100 text-yellow-700"
                    : "bg-gray-100 text-gray-600"
            }
            className={className}
        />
    );
}