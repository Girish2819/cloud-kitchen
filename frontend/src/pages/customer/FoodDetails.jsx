import { useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import {
    ArrowLeft,
    Clock,
    UtensilsCrossed,
    AlertCircle,
    Tag,
    ChevronRight,
} from "lucide-react";

import Loader from "../../components/common/Loader.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import QuantitySelector from "../../components/common/QuantitySelector.jsx";

import FoodCard from "../../components/customer/FoodCard.jsx";
import AddToCartButton from "../../components/customer/AddToCartButton.jsx";

import { useCart } from "../../hooks/useCart.js";

import {
    getMenuItemById,
    getMenuItems,
} from "../../services/menu.service.js";

import formatCurrency from "../../utils/formatCurrency.js";

export default function FoodDetails() {

    const { id } = useParams();

    return <FoodDetailsContent key={id} id={id} />;
}

function FoodDetailsContent({ id }) {

    const { updating } = useCart();

    const [quantity, setQuantity] = useState(1);

    const [item, setItem] = useState(null);
    const [relatedItems, setRelatedItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryCount, setRetryCount] = useState(0);

    // Fetch food details and related dishes.

    useEffect(() => {

        let active = true;

        const fetchFoodDetails = async () => {

            setLoading(true);
            setError("");
            setItem(null);
            setRelatedItems([]);

            try {

                const data = await getMenuItemById(id);

                if (!active) return;

                setItem(data);

                // Fetch related dishes from the same category.

                try {

                    const result = await getMenuItems({
                        categoryId: data.category_id,
                        limit: 5,
                    });

                    if (active) {

                        setRelatedItems(
                            result.items
                                .filter(
                                    (food) =>
                                        String(food.id) !== String(id)
                                )
                                .slice(0, 4)
                        );

                    }

                } catch {

                    // Related dishes are optional.

                    if (active) {
                        setRelatedItems([]);
                    }

                }

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        "Unable to load food details."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        fetchFoodDetails();

        return () => {
            active = false;
        };

    }, [id, retryCount]);

    // Loading state.

    if (loading) {

        return (
            <Loader message="Loading food details..." />
        );

    }

    // Error state.

    if (error || !item) {

        return (
            <section className="mx-auto max-w-7xl px-6 py-16">

                <EmptyState
                    icon={AlertCircle}
                    title="Food item unavailable"
                    description={
                        error ||
                        "This dish is currently unavailable."
                    }
                    actionLabel="Try Again"
                    onAction={() =>
                        setRetryCount((count) => count + 1)
                    }
                />

                <div className="mt-6 text-center">

                    <Link
                        to="/menu"
                        className="font-semibold text-primary"
                    >
                        Back to Menu
                    </Link>

                </div>

            </section>
        );

    }

    // Calculate prices.

    const sellingPrice =
        item.selling_price ??
        item.discount_price ??
        item.price;

    const hasDiscount =
        item.discount_price != null &&
        Number(item.discount_price) < Number(item.price);

    const discountPercentage = hasDiscount
        ? Math.round(
            (
                (Number(item.price) -
                    Number(item.discount_price)) /
                Number(item.price)
            ) * 100
        )
        : 0;

    const itemTotal = Number(sellingPrice) * quantity;

    const isAvailable =
        item.is_available &&
        item.category_is_active !== false;

    return (
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

            {/* Breadcrumb */}

            <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-gray-500">

                <Link to="/" className="hover:text-primary">
                    Home
                </Link>

                <ChevronRight size={15} />

                <Link to="/menu" className="hover:text-primary">
                    Menu
                </Link>

                <ChevronRight size={15} />

                <span className="font-medium text-gray-900">
                    {item.name}
                </span>

            </div>

            {/* Back button */}

            <Link
                to="/menu"
                className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary"
            >

                <ArrowLeft size={18} />

                Back to Menu

            </Link>

            {/* Main food details */}

            <div className="grid overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm lg:grid-cols-2">

                {/* Food image */}

                <div className="relative flex min-h-80 items-center justify-center overflow-hidden bg-primary-light lg:min-h-[500px]">

                    {item.image_url ? (

                        <img
                            src={item.image_url}
                            alt={item.name}
                            className="absolute inset-0 h-full w-full object-cover"
                        />

                    ) : (

                        <UtensilsCrossed
                            size={100}
                            className="text-orange-300"
                        />

                    )}

                    {hasDiscount && (

                        <div className="absolute left-5 top-5 flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 font-bold text-white">

                            <Tag size={18} />

                            {discountPercentage}% OFF

                        </div>

                    )}

                </div>

                {/* Food information */}

                <div className="p-6 sm:p-10">

                    <div className="flex flex-wrap items-center gap-3">

                        <Link
                            to={`/menu?categoryId=${item.category_id}`}
                            className="rounded-full bg-primary-light px-4 py-2 text-xs font-bold uppercase text-primary"
                        >
                            {item.category_name}
                        </Link>

                        <span
                            className={`rounded-full px-4 py-2 text-xs font-semibold ${
                                item.is_veg
                                    ? "bg-green-50 text-green-700"
                                    : "bg-red-50 text-red-700"
                            }`}
                        >
                            {item.is_veg
                                ? "Vegetarian"
                                : "Non-Vegetarian"}
                        </span>

                    </div>

                    {/* Food name */}

                    <h1 className="mt-5 text-3xl font-extrabold text-gray-900 sm:text-4xl">

                        {item.name}

                    </h1>

                    {/* Preparation time */}

                    <div className="mt-4 flex items-center gap-2 text-sm text-gray-500">

                        <Clock size={18} />

                        {item.preparation_time} minutes preparation

                    </div>

                    {/* Description */}

                    <p className="mt-6 leading-8 text-gray-600">

                        {item.description ||
                            "Freshly prepared in our kitchen for you."}

                    </p>

                    {/* Price */}

                    <div className="mt-8 flex flex-wrap items-center gap-4">

                        <span className="text-4xl font-extrabold text-gray-900">

                            {formatCurrency(sellingPrice)}

                        </span>

                        {hasDiscount && (

                            <>

                                <span className="text-xl text-gray-400 line-through">

                                    {formatCurrency(item.price)}

                                </span>

                                <span className="rounded-lg bg-green-50 px-3 py-2 text-sm font-semibold text-green-700">

                                    Save{" "}
                                    {formatCurrency(
                                        Number(item.price) -
                                        Number(sellingPrice)
                                    )}

                                </span>

                            </>

                        )}

                    </div>

                    <div className="my-8 border-t border-gray-100" />

                    {/* Availability */}

                    <div className="flex items-center gap-2">

                        <span
                            className={`h-2.5 w-2.5 rounded-full ${
                                isAvailable
                                    ? "bg-green-500"
                                    : "bg-red-500"
                            }`}
                        />

                        <span
                            className={`text-sm font-semibold ${
                                isAvailable
                                    ? "text-green-700"
                                    : "text-red-700"
                            }`}
                        >

                            {isAvailable
                                ? "Available to order"
                                : "Currently unavailable"}

                        </span>

                    </div>

                    {/* Quantity selector */}

                    <div className="mt-6">

                        <p className="mb-3 text-sm font-bold text-gray-700">

                            Quantity

                        </p>

                        <QuantitySelector
                            quantity={quantity}
                            onChange={setQuantity}
                            min={1}
                            max={99}
                            disabled={
                                updating || !isAvailable
                            }
                        />

                    </div>

                    {/* Dynamic item total */}

                    <div className="mt-6 flex items-center justify-between rounded-xl bg-gray-50 p-4">

                        <span className="font-medium text-gray-600">

                            Item Total

                        </span>

                        <span className="text-xl font-bold text-gray-900">

                            {formatCurrency(itemTotal)}

                        </span>

                    </div>

                    {/* Add to Cart */}

                    <AddToCartButton
                        item={item}
                        quantity={quantity}
                        className="mt-5 w-full py-4"
                    />

                    <p className="mt-4 text-center text-xs text-gray-500">

                        Cash on delivery supported

                    </p>

                </div>

            </div>

            {/* Related dishes */}

            {relatedItems.length > 0 && (

                <section className="py-16">

                    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

                        <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">

                            You May Also Like

                        </h2>

                        <Link
                            to={`/menu?categoryId=${item.category_id}`}
                            className="text-sm font-semibold text-primary"
                        >

                            View Category

                        </Link>

                    </div>

                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">

                        {relatedItems.map((food) => (

                            <FoodCard
                                key={food.id}
                                item={food}
                            />

                        ))}

                    </div>

                </section>

            )}

        </section>
    );
}