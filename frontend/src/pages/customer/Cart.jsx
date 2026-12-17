import { Link } from "react-router-dom";

import {
    ShoppingCart,
    ArrowLeft,
    ArrowRight,
    Trash2,
    ShieldCheck,
    AlertCircle,
    RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

import { useCart } from "../../hooks/useCart.js";

import CartItem from "../../components/customer/CartItem.jsx";

import Loader from "../../components/common/Loader.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Button from "../../components/common/Button.jsx";

import formatCurrency from "../../utils/formatCurrency.js";

export default function Cart() {

    const {
        items,
        totals,
        cartCount,
        uniqueItems,
        isEmpty,
        canCheckout,
        loading,
        updating,
        error,
        refreshCart,
        clearCart,
    } = useCart();

    // Clear complete cart.

    const handleClearCart = async () => {

        const confirmed = window.confirm(
            "Are you sure you want to remove all items from your cart?"
        );

        if (!confirmed) return;

        try {

            await clearCart();

            toast.success("Cart cleared successfully");

        } catch (err) {

            toast.error(
                err.response?.data?.message ||
                err.message ||
                "Unable to clear cart."
            );

        }

    };

    // Refresh cart.

    const handleRefresh = async () => {

        try {

            await refreshCart();

        } catch (err) {

            toast.error(
                err.response?.data?.message ||
                "Unable to refresh cart."
            );

        }

    };

    // Loading state.

    if (loading) {

        return <Loader message="Loading your cart..." />;

    }

    // Error state when cart data is unavailable.

    if (error && isEmpty) {

        return (
            <section className="mx-auto max-w-7xl px-6 py-16">

                <EmptyState
                    icon={AlertCircle}
                    title="Unable to load cart"
                    description={error}
                    actionLabel="Try Again"
                    onAction={handleRefresh}
                />

            </section>
        );

    }

    // Empty cart state.

    if (isEmpty) {

        return (
            <section className="mx-auto max-w-7xl px-6 py-16">

                <EmptyState
                    icon={ShoppingCart}
                    title="Your cart is empty"
                    description="Explore our delicious menu and add your favourite dishes."
                />

                <div className="mt-6 text-center">

                    <Link
                        to="/menu"
                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-bold text-white hover:bg-primary-dark"
                    >

                        Explore Menu

                        <ArrowRight size={18} />

                    </Link>

                </div>

            </section>
        );

    }

    return (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

            {/* Back to menu */}

            <Link
                to="/menu"
                className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary"
            >

                <ArrowLeft size={18} />

                Continue Shopping

            </Link>

            {/* Page header */}

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

                <div>

                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">

                        Shopping Cart

                    </h1>

                    <p className="mt-2 text-gray-500">

                        {cartCount}{" "}
                        {cartCount === 1 ? "item" : "items"}{" "}
                        across {uniqueItems}{" "}
                        {uniqueItems === 1 ? "dish" : "dishes"}

                    </p>

                </div>

                <div className="flex items-center gap-3">

                    <Button
                        variant="secondary"
                        onClick={handleRefresh}
                        disabled={updating}
                    >

                        <RefreshCw size={16} />

                        Refresh

                    </Button>

                    <Button
                        variant="danger"
                        onClick={handleClearCart}
                        disabled={updating}
                    >

                        <Trash2 size={16} />

                        Clear Cart

                    </Button>

                </div>

            </div>

            {/* Error message */}

            {error && (

                <div
                    role="alert"
                    className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >

                    <AlertCircle size={20} />

                    {error}

                </div>

            )}

            {/* Unavailable items warning */}

            {Number(totals.unavailable_items) > 0 && (

                <div className="mb-6 flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">

                    <AlertCircle
                        size={20}
                        className="shrink-0"
                    />

                    <p>

                        Some items are currently unavailable.
                        Please remove them before checkout.

                    </p>

                </div>

            )}

            {/* Main cart layout */}

            <div className="grid items-start gap-8 lg:grid-cols-3">

                {/* Cart items */}

                <div className="space-y-4 lg:col-span-2">

                    {items.map((item) => (

                        <CartItem
                            key={item.id}
                            item={item}
                        />

                    ))}

                </div>

                {/* Order summary */}

                <aside className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm lg:sticky lg:top-28">

                    <h2 className="text-xl font-extrabold text-gray-900">

                        Order Summary

                    </h2>

                    <div className="mt-6 space-y-4">

                        <div className="flex justify-between gap-3 text-sm">

                            <span className="text-gray-500">

                                Original subtotal

                            </span>

                            <span className="font-semibold">

                                {formatCurrency(
                                    totals.original_subtotal
                                )}

                            </span>

                        </div>

                        <div className="flex justify-between gap-3 text-sm">

                            <span className="text-gray-500">

                                Item discount

                            </span>

                            <span className="font-semibold text-green-600">

                                -{formatCurrency(
                                    totals.total_discount
                                )}

                            </span>

                        </div>

                        <div className="flex justify-between gap-3 text-sm">

                            <span className="text-gray-500">

                                Delivery fee

                            </span>

                            <span className="text-right text-xs text-gray-500">

                                At checkout

                            </span>

                        </div>

                        <div className="flex justify-between gap-3 text-sm">

                            <span className="text-gray-500">

                                Taxes

                            </span>

                            <span className="text-right text-xs text-gray-500">

                                At checkout

                            </span>

                        </div>

                    </div>

                    <div className="my-5 border-t border-gray-100" />

                    {/* Subtotal */}

                    <div className="flex items-center justify-between gap-3">

                        <span className="font-bold text-gray-900">

                            Subtotal

                        </span>

                        <span className="text-2xl font-extrabold text-gray-900">

                            {formatCurrency(
                                totals.subtotal
                            )}

                        </span>

                    </div>

                    {/* Total savings */}

                    {Number(totals.total_discount) > 0 && (

                        <div className="mt-4 rounded-xl bg-green-50 p-3 text-center text-sm font-semibold text-green-700">

                            You saved{" "}

                            {formatCurrency(
                                totals.total_discount
                            )}

                            {" "}on your order!

                        </div>

                    )}

                    {/* Checkout button */}

                    {canCheckout && !updating ? (

                        <Link
                            to="/checkout"
                            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-4 font-bold text-white hover:bg-primary-dark"
                        >

                            Proceed to Checkout

                            <ArrowRight size={19} />

                        </Link>

                    ) : (

                        <Button
                            disabled
                            className="mt-6 w-full py-4"
                        >

                            Proceed to Checkout

                        </Button>

                    )}

                    <div className="mt-5 flex items-center justify-center gap-2 text-xs text-gray-500">

                        <ShieldCheck
                            size={17}
                            className="text-green-600"
                        />

                        Cash on delivery supported

                    </div>

                </aside>

            </div>

        </section>
    );
}