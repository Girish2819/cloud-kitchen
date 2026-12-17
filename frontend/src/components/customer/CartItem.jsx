import { Link } from "react-router-dom";

import {
    Trash2,
    UtensilsCrossed,
    AlertCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import QuantitySelector from "../common/QuantitySelector.jsx";

import { useCart } from "../../hooks/useCart.js";

import formatCurrency from "../../utils/formatCurrency.js";

export default function CartItem({ item }) {

    const {
        updateQuantity,
        removeItem,
        updating,
    } = useCart();

    const quantity = Number(item.quantity);

    const sellingPrice =
        item.selling_price ??
        item.discount_price ??
        item.price;

    const hasDiscount =
        Number(item.discount_amount) > 0;

    const isAvailable = item.can_order === true;

    // Update item quantity.

    const handleQuantityChange = async (newQuantity) => {

        try {

            await updateQuantity(
                item.id,
                newQuantity
            );

            toast.success("Quantity updated");

        } catch (error) {

            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to update quantity."
            );

        }

    };

    // Remove item from cart.

    const handleRemove = async () => {

        try {

            await removeItem(item.id);

            toast.success(
                `${item.name} removed from cart`
            );

        } catch (error) {

            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to remove item."
            );

        }

    };

    return (
        <article className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">

            <div className="flex flex-col gap-4 sm:flex-row">

                {/* Food image */}

                <Link
                    to={`/menu/${item.menu_item_id}`}
                    className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary-light sm:w-28"
                >

                    {item.image_url ? (

                        <img
                            src={item.image_url}
                            alt={item.name}
                            className="h-full w-full object-cover"
                        />

                    ) : (

                        <UtensilsCrossed
                            size={36}
                            className="text-orange-300"
                        />

                    )}

                </Link>

                {/* Food information */}

                <div className="min-w-0 flex-1">

                    <p className="text-xs font-semibold uppercase text-primary">

                        {item.category_name}

                    </p>

                    <Link
                        to={`/menu/${item.menu_item_id}`}
                        className="mt-1 block text-lg font-bold text-gray-900 hover:text-primary"
                    >

                        {item.name}

                    </Link>

                    <p className="mt-1 text-xs text-gray-500">

                        {item.is_veg
                            ? "Vegetarian"
                            : "Non-Vegetarian"}

                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2">

                        <span className="font-bold text-gray-900">

                            {formatCurrency(sellingPrice)}

                        </span>

                        {hasDiscount && (

                            <span className="text-sm text-gray-400 line-through">

                                {formatCurrency(item.price)}

                            </span>

                        )}

                        <span className="text-xs text-gray-500">

                            / item

                        </span>

                    </div>

                    {/* Availability warning */}

                    {!isAvailable && (

                        <div className="mt-3 flex items-center gap-2 text-sm font-medium text-red-600">

                            <AlertCircle size={16} />

                            Currently unavailable

                        </div>

                    )}

                </div>

                {/* Item total and remove button */}

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">

                    <span className="text-lg font-extrabold text-gray-900">

                        {formatCurrency(item.item_total)}

                    </span>

                    <button
                        type="button"
                        onClick={handleRemove}
                        disabled={updating}
                        aria-label={`Remove ${item.name}`}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >

                        <Trash2 size={17} />

                        Remove

                    </button>

                </div>

            </div>

            {/* Quantity and savings */}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-gray-100 pt-4">

                <QuantitySelector
                    quantity={quantity}
                    onChange={handleQuantityChange}
                    min={1}
                    max={isAvailable ? 99 : quantity}
                    disabled={updating}
                />

                {hasDiscount && (

                    <span className="rounded-lg bg-green-50 px-3 py-2 text-sm font-semibold text-green-700">

                        You save{" "}
                        {formatCurrency(
                            item.discount_amount
                        )}

                    </span>

                )}

            </div>

        </article>
    );
}