import { Link } from "react-router-dom";

import {
    Clock,
    UtensilsCrossed,
    ArrowRight,
} from "lucide-react";

import formatCurrency from "../../utils/formatCurrency.js";

import AddToCartButton from "./AddToCartButton.jsx";

export default function FoodCard({ item }) {

    const sellingPrice =
        item.selling_price ??
        item.discount_price ??
        item.price;

    const hasDiscount =
        item.discount_price != null &&
        Number(item.discount_price) <
            Number(item.price);

    const discountPercentage = hasDiscount
        ? Math.round(
            (
                (Number(item.price) -
                    Number(item.discount_price)) /
                Number(item.price)
            ) * 100
        )
        : 0;

    return (
        <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:shadow-lg">

            {/* Food image */}

            <Link
                to={`/menu/${item.id}`}
                className="relative flex h-52 items-center justify-center overflow-hidden bg-primary-light"
            >

                {item.image_url ? (

                    <img
                        src={item.image_url}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />

                ) : (

                    <UtensilsCrossed
                        size={60}
                        className="text-orange-300"
                    />

                )}

                {hasDiscount && (

                    <span className="absolute left-3 top-3 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white">

                        {discountPercentage}% OFF

                    </span>

                )}

                <span
                    aria-label={
                        item.is_veg
                            ? "Vegetarian"
                            : "Non-Vegetarian"
                    }
                    className={`absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded border-2 bg-white ${
                        item.is_veg
                            ? "border-green-600"
                            : "border-red-600"
                    }`}
                >

                    <span
                        className={`h-3 w-3 rounded-full ${
                            item.is_veg
                                ? "bg-green-600"
                                : "bg-red-600"
                        }`}
                    />

                </span>

            </Link>

            {/* Food information */}

            <div className="flex flex-1 flex-col p-5">

                <span className="text-xs font-semibold uppercase tracking-wide text-primary">

                    {item.category_name}

                </span>

                <Link to={`/menu/${item.id}`}>

                    <h3 className="mt-2 text-lg font-bold text-gray-900 transition hover:text-primary">

                        {item.name}

                    </h3>

                </Link>

                <p className="mt-2 line-clamp-2 text-sm leading-6 text-gray-500">

                    {item.description ||
                        "Freshly prepared for you."}

                </p>

                <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">

                    <Clock size={15} />

                    {item.preparation_time} min

                </div>

                {/* Price */}

                <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">

                    <span className="text-xl font-extrabold text-gray-900">

                        {formatCurrency(sellingPrice)}

                    </span>

                    {hasDiscount && (

                        <span className="text-sm text-gray-400 line-through">

                            {formatCurrency(item.price)}

                        </span>

                    )}

                </div>

                {/* Actions */}

                <AddToCartButton
                    item={item}
                    className="mt-4 w-full"
                />

                <Link
                    to={`/menu/${item.id}`}
                    className="mt-3 flex items-center justify-center gap-2 text-sm font-semibold text-primary"
                >

                    View Details

                    <ArrowRight size={15} />

                </Link>

            </div>

        </article>
    );
}