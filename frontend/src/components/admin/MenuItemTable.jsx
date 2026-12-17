import { useState } from "react";

import {
    Utensils,
    Pencil,
    Trash2,
    Star,
    ToggleLeft,
    ToggleRight,
    Clock,
} from "lucide-react";

import {
    FoodTypeBadge,
    AvailabilityBadge,
    FeaturedBadge,
} from "../common/FoodStatusBadge.jsx";

import Loader from "../common/Loader.jsx";
import formatCurrency from "../../utils/formatCurrency.js";

function FoodThumbnail({ item }) {

    const [failed, setFailed] = useState(false);

    return (
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-orange-50 text-primary">

            {item.image_url && !failed ? (

                <img
                    src={item.image_url}
                    alt={item.name}
                    loading="lazy"
                    onError={() => setFailed(true)}
                    className="h-full w-full object-cover"
                />

            ) : (

                <Utensils size={24} />

            )}

        </div>
    );
}

export default function MenuItemTable({
    items = [],
    loading = false,
    disabled = false,
    onEdit,
    onToggleAvailability,
    onToggleFeatured,
    onDelete,
}) {

    return (
        <section className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

            {/* Table header */}

            <div className="flex items-center justify-between border-b border-gray-100 p-5">

                <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">

                    <Utensils
                        size={22}
                        className="text-primary"
                    />

                    Menu Items

                </h2>

                <span className="text-sm text-gray-500">
                    {items.length} items
                </span>

            </div>

            {loading ? (

                <div className="p-12">
                    <Loader message="Loading menu items..." />
                </div>

            ) : items.length === 0 ? (

                <div className="flex flex-col items-center gap-3 p-12 text-gray-400">

                    <Utensils size={44} />

                    <p>No food items found.</p>

                </div>

            ) : (

                <div className="overflow-x-auto">

                    <table className="w-full min-w-[1150px] text-left">

                        <thead className="bg-gray-50">

                            <tr className="text-xs font-semibold uppercase tracking-wide text-gray-500">

                                <th className="px-5 py-4">Food Item</th>
                                <th className="px-5 py-4">Category</th>
                                <th className="px-5 py-4">Price</th>
                                <th className="px-5 py-4">Food Type</th>
                                <th className="px-5 py-4">Availability</th>
                                <th className="px-5 py-4">Featured</th>
                                <th className="px-5 py-4">Actions</th>

                            </tr>

                        </thead>

                        <tbody className="divide-y divide-gray-100">

                            {items.map((item) => (

                                <tr
                                    key={item.id}
                                    className="transition hover:bg-gray-50"
                                >

                                    {/* Food information */}

                                    <td className="px-5 py-4">

                                        <div className="flex items-center gap-3">

                                            <FoodThumbnail
                                                key={`${item.id}-${item.image_url}`}
                                                item={item}
                                            />

                                            <div className="min-w-0">

                                                <p className="font-semibold text-gray-900">
                                                    {item.name}
                                                </p>

                                                <p
                                                    title={item.description || ""}
                                                    className="mt-1 max-w-48 truncate text-xs text-gray-500"
                                                >
                                                    {item.description || "No description"}
                                                </p>

                                                <p className="mt-2 flex items-center gap-1 text-xs text-gray-500">

                                                    <Clock size={13} />

                                                    {item.preparation_time} min

                                                </p>

                                            </div>

                                        </div>

                                    </td>

                                    {/* Category */}

                                    <td className="px-5 py-4">

                                        <p className="text-sm font-medium text-gray-700">
                                            {item.category_name}
                                        </p>

                                        {!item.category_is_active && (

                                            <p className="mt-1 text-xs text-red-600">
                                                Inactive category
                                            </p>

                                        )}

                                    </td>

                                    {/* Pricing */}

                                    <td className="whitespace-nowrap px-5 py-4">

                                        <p className="font-bold text-primary">

                                            {formatCurrency(
                                                item.selling_price ??
                                                item.discount_price ??
                                                item.price
                                            )}

                                        </p>

                                        {item.discount_price !== null &&
                                            item.discount_price !== undefined && (

                                            <p className="mt-1 text-xs text-gray-400 line-through">

                                                {formatCurrency(item.price)}

                                            </p>

                                        )}

                                    </td>

                                    {/* Food type */}

                                    <td className="px-5 py-4">

                                        <FoodTypeBadge
                                            isVeg={item.is_veg}
                                        />

                                    </td>

                                    {/* Availability */}

                                    <td className="px-5 py-4">

                                        <AvailabilityBadge
                                            isAvailable={item.is_available}
                                        />

                                        {item.is_available &&
                                            !item.category_is_active && (

                                            <p className="mt-2 text-xs text-red-600">
                                                Hidden from customers
                                            </p>

                                        )}

                                    </td>

                                    {/* Featured status */}

                                    <td className="px-5 py-4">

                                        <FeaturedBadge
                                            isFeatured={item.is_featured}
                                        />

                                    </td>

                                    {/* Actions */}

                                    <td className="px-5 py-4">

                                        <div className="flex items-center gap-2">

                                            <button
                                                type="button"
                                                title="Edit food item"
                                                aria-label={`Edit ${item.name}`}
                                                disabled={disabled}
                                                onClick={() => onEdit(item)}
                                                className="rounded-lg bg-blue-50 p-2.5 text-blue-600 hover:bg-blue-100 disabled:opacity-50"
                                            >

                                                <Pencil size={17} />

                                            </button>

                                            <button
                                                type="button"
                                                title={
                                                    item.is_available
                                                        ? "Mark unavailable"
                                                        : "Mark available"
                                                }
                                                aria-label={`Change availability of ${item.name}`}
                                                disabled={disabled}
                                                onClick={() => onToggleAvailability(item)}
                                                className={`rounded-lg p-2.5 disabled:opacity-50 ${
                                                    item.is_available
                                                        ? "bg-green-50 text-green-600 hover:bg-green-100"
                                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                                }`}
                                            >

                                                {item.is_available ? (

                                                    <ToggleRight size={19} />

                                                ) : (

                                                    <ToggleLeft size={19} />

                                                )}

                                            </button>

                                            <button
                                                type="button"
                                                title={
                                                    item.is_featured
                                                        ? "Remove from featured"
                                                        : "Mark as featured"
                                                }
                                                aria-label={`Change featured status of ${item.name}`}
                                                disabled={disabled}
                                                onClick={() => onToggleFeatured(item)}
                                                className="rounded-lg bg-yellow-50 p-2.5 text-yellow-600 hover:bg-yellow-100 disabled:opacity-50"
                                            >

                                                <Star
                                                    size={17}
                                                    fill={
                                                        item.is_featured
                                                            ? "currentColor"
                                                            : "none"
                                                    }
                                                />

                                            </button>

                                            <button
                                                type="button"
                                                title="Delete food item"
                                                aria-label={`Delete ${item.name}`}
                                                disabled={disabled}
                                                onClick={() => onDelete(item)}
                                                className="rounded-lg bg-red-50 p-2.5 text-red-600 hover:bg-red-100 disabled:opacity-50"
                                            >

                                                <Trash2 size={17} />

                                            </button>

                                        </div>

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            )}

        </section>
    );
}