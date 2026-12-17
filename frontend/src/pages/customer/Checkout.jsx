import {
    useState,
    useEffect,
    useRef,
} from "react";

import {
    Link,
    useNavigate,
} from "react-router-dom";

import {
    ArrowLeft,
    ShoppingCart,
    AlertCircle,
    MessageSquare,
    ShieldCheck,
    LockKeyhole,
} from "lucide-react";

import toast from "react-hot-toast";

import { useCart } from "../../hooks/useCart.js";

import AddressSelector from "../../components/customer/AddressSelector.jsx";
import PaymentMethod from "../../components/customer/PaymentMethod.jsx";
import CheckoutSummary from "../../components/customer/CheckoutSummary.jsx";

import Loader from "../../components/common/Loader.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Button from "../../components/common/Button.jsx";

import {
    getAddresses,
} from "../../services/address.service.js";

import {
    placeOrder,
} from "../../services/order.service.js";

import calculateCheckoutTotals
    from "../../utils/calculateCheckoutTotals.js";

export default function Checkout() {

    const navigate = useNavigate();

    const {
        items,
        totals,
        isEmpty,
        canCheckout,
        loading: cartLoading,
        updating: cartUpdating,
        error: cartError,
        refreshCart,
    } = useCart();

    const [addresses, setAddresses] = useState([]);
    const [selectedAddressId, setSelectedAddressId] =
        useState(null);

    const [addressLoading, setAddressLoading] =
        useState(true);

    const [addressError, setAddressError] =
        useState("");

    const [retryCount, setRetryCount] =
        useState(0);

    const [paymentMethod, setPaymentMethod] =
        useState("cod");

    const [customerNote, setCustomerNote] =
        useState("");

    const [submitting, setSubmitting] =
        useState(false);

    const [orderError, setOrderError] =
        useState("");

    const [completedOrder, setCompletedOrder] =
        useState(null);

    const submissionRef = useRef(false);

    // Fetch saved delivery addresses.

    useEffect(() => {

        let active = true;

        const fetchAddresses = async () => {

            setAddressLoading(true);
            setAddressError("");

            try {

                const data = await getAddresses();

                if (!active) return;

                const addressList =
                    Array.isArray(data) ? data : [];

                setAddresses(addressList);

                // Automatically select default address.

                setSelectedAddressId((previous) => {

                    const existingAddress =
                        addressList.find(
                            (address) =>
                                address.id === previous
                        );

                    if (existingAddress) {
                        return existingAddress.id;
                    }

                    const defaultAddress =
                        addressList.find(
                            (address) =>
                                address.is_default
                        );

                    return (
                        defaultAddress?.id ??
                        addressList[0]?.id ??
                        null
                    );

                });

            } catch (error) {

                if (active) {

                    setAddressError(
                        error.response?.data?.message ||
                        "Unable to fetch delivery addresses."
                    );

                }

            } finally {

                if (active) {
                    setAddressLoading(false);
                }

            }

        };

        fetchAddresses();

        return () => {
            active = false;
        };

    }, [retryCount]);

    // Handle newly created address.

    const handleAddressCreated = (newAddress) => {

        setAddresses((previous) => {

            const updatedAddresses =
                previous
                    .filter(
                        (address) =>
                            address.id !== newAddress.id
                    )
                    .map((address) => ({

                        ...address,

                        is_default: newAddress.is_default
                            ? false
                            : address.is_default,

                    }));

            return [
                newAddress,
                ...updatedAddresses,
            ];

        });

        setSelectedAddressId(newAddress.id);
        setAddressError("");
        setOrderError("");

    };

    // Handle address selection.

    const handleSelectAddress = (id) => {

        setSelectedAddressId(id);
        setOrderError("");

    };

    // Refresh cart.

    const handleRefreshCart = async () => {

        try {

            await refreshCart();

        } catch (error) {

            toast.error(
                error.response?.data?.message ||
                "Unable to refresh cart."
            );

        }

    };

    // Validate selected address.

    const selectedAddress = addresses.find(
        (address) =>
            address.id === selectedAddressId
    );

    // Calculate checkout totals.

    let checkoutTotals = null;
    let calculationError = "";

    try {

        checkoutTotals =
            calculateCheckoutTotals(totals);

    } catch {

        calculationError =
            "Unable to calculate order totals. Please refresh your cart.";

    }

    // Determine checkout eligibility.

    const canPlaceOrder = Boolean(

        canCheckout &&
        !isEmpty &&
        !cartLoading &&
        !cartUpdating &&
        !cartError &&
        !addressLoading &&
        !addressError &&
        selectedAddress &&
        paymentMethod === "cod" &&
        customerNote.trim().length <= 500 &&
        checkoutTotals &&
        !calculationError &&
        !submitting &&
        !completedOrder

    );

    // Place customer order.

    const handlePlaceOrder = async () => {

        if (submissionRef.current) return;

        setOrderError("");

        if (!selectedAddress) {

            toast.error(
                "Please select a delivery address."
            );

            return;

        }

        if (!canPlaceOrder) {

            toast.error(
                "Please verify your checkout details."
            );

            return;

        }

        submissionRef.current = true;
        setSubmitting(true);

        try {

            const payload = {
                addressId: selectedAddress.id,
                paymentMethod,
                customerNote:
                    customerNote.trim() || null,
            };

            // Backend creates the order, payment,
            // order items and status history.

            const order = await placeOrder(payload);

            // Prevent another submission after success.

            setCompletedOrder(order);

            toast.success(
                "Order placed successfully!"
            );

            // Backend has already cleared the cart.
            // Only synchronize frontend cart state.

            try {

                await refreshCart();

            } catch {

                toast.error(
                    "Order placed, but cart refresh failed."
                );

            }

            navigate(
                `/order-success/${order.id}`,
                {
                    replace: true,
                    state: { order },
                }
            );

        } catch (error) {

            const status = error.response?.status;

            const message =
                !error.response || status >= 500
                    ? "Order confirmation could not be received. Check your order history before trying again."
                    : error.response?.data?.message ||
                      "Unable to place your order.";

            setOrderError(message);

            toast.error(message);

            // Refresh cart if prices or availability changed.

            if (status === 409) {

                try {

                    await refreshCart();

                } catch {

                    // CartContext handles refresh errors.

                }

            }

        } finally {

            submissionRef.current = false;
            setSubmitting(false);

        }

    };

    // Order successfully created.

    if (completedOrder) {

        return (
            <Loader message="Your order has been placed. Redirecting..." />
        );

    }

    // Cart loading state.

    if (cartLoading && !submitting) {

        return (
            <Loader message="Preparing checkout..." />
        );

    }

    // Cart error state.

    if (cartError && isEmpty && !submitting) {

        return (
            <section className="mx-auto max-w-7xl px-6 py-16">

                <EmptyState
                    icon={AlertCircle}
                    title="Unable to load checkout"
                    description={cartError}
                    actionLabel="Try Again"
                    onAction={handleRefreshCart}
                />

            </section>
        );

    }

    // Empty cart state.

    if (isEmpty && !submitting) {

        return (
            <section className="mx-auto max-w-7xl px-6 py-16">

                <EmptyState
                    icon={ShoppingCart}
                    title="Your cart is empty"
                    description="Add your favourite dishes before proceeding to checkout."
                    actionLabel="Explore Menu"
                    onAction={() => navigate("/menu")}
                />

            </section>
        );

    }

    // Unavailable cart items.

    if (!canCheckout && !submitting) {

        return (
            <section className="mx-auto max-w-7xl px-6 py-16">

                <EmptyState
                    icon={AlertCircle}
                    title="Checkout unavailable"
                    description="Please review your cart and remove unavailable items."
                    actionLabel="Return to Cart"
                    onAction={() => navigate("/cart")}
                />

            </section>
        );

    }

    // Calculation error.

    if (!checkoutTotals || calculationError) {

        return (
            <section className="mx-auto max-w-7xl px-6 py-16">

                <EmptyState
                    icon={AlertCircle}
                    title="Unable to calculate totals"
                    description={calculationError}
                    actionLabel="Refresh Cart"
                    onAction={handleRefreshCart}
                />

            </section>
        );

    }

    return (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

            {/* Back navigation */}

            <Link
                to="/cart"
                className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary"
            >

                <ArrowLeft size={18} />

                Back to Cart

            </Link>

            {/* Checkout header */}

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

                <div>

                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">

                        Checkout

                    </h1>

                    <p className="mt-2 text-gray-500">

                        Complete your delivery and payment details.

                    </p>

                </div>

                <div className="flex items-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">

                    <LockKeyhole size={18} />

                    Secure Checkout

                </div>

            </div>

            {/* Order errors */}

            {(orderError || cartError) && (

                <div
                    role="alert"
                    className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >

                    <AlertCircle
                        size={20}
                        className="shrink-0"
                    />

                    <div>

                        <p>{orderError || cartError}</p>

                        {cartError && (

                            <Button
                                variant="secondary"
                                onClick={handleRefreshCart}
                                disabled={submitting}
                                className="mt-3"
                            >

                                Refresh Cart

                            </Button>

                        )}

                    </div>

                </div>

            )}

            {/* Checkout layout */}

            <div className="grid items-start gap-8 lg:grid-cols-3">

                <div className="space-y-6 lg:col-span-2">

                    {/* Delivery address */}

                    <AddressSelector
                        addresses={addresses}
                        selectedAddressId={selectedAddressId}
                        onSelect={handleSelectAddress}
                        onAddressCreated={handleAddressCreated}
                        loading={addressLoading}
                        disabled={submitting}
                        error={addressError}
                        onRetry={() =>
                            setRetryCount(
                                (previous) => previous + 1
                            )
                        }
                    />

                    {/* Payment method */}

                    <PaymentMethod
                        selectedMethod={paymentMethod}
                        onChange={setPaymentMethod}
                        disabled={submitting}
                    />

                    {/* Customer instructions */}

                    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">

                        <div className="mb-5 flex items-center gap-3">

                            <div className="rounded-xl bg-primary-light p-3 text-primary">

                                <MessageSquare size={23} />

                            </div>

                            <div>

                                <h2 className="text-xl font-bold text-gray-900">

                                    Delivery Instructions

                                </h2>

                                <p className="mt-1 text-sm text-gray-500">

                                    Additional instructions for your order.

                                </p>

                            </div>

                        </div>

                        <label
                            htmlFor="customerNote"
                            className="mb-2 block text-sm font-semibold text-gray-700"
                        >

                            Order Note (Optional)

                        </label>

                        <textarea
                            id="customerNote"
                            value={customerNote}
                            onChange={(event) =>
                                setCustomerNote(
                                    event.target.value
                                )
                            }
                            disabled={submitting}
                            maxLength={500}
                            rows={4}
                            placeholder="Example: Please deliver fresh and hot food."
                            className="w-full resize-none rounded-xl border border-gray-200 p-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-orange-100 disabled:bg-gray-50"
                        />

                        <p className="mt-2 text-right text-xs text-gray-500">

                            {customerNote.length}/500 characters

                        </p>

                    </section>

                    {/* Checkout information */}

                    <div className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">

                        <ShieldCheck
                            size={22}
                            className="shrink-0 text-green-600"
                        />

                        <p>

                            Please verify your delivery address
                            and order details before placing
                            your order. Payment will be collected
                            upon delivery.

                        </p>

                    </div>

                </div>

                {/* Order summary */}

                <CheckoutSummary
                    items={items}
                    totals={checkoutTotals}
                    onPlaceOrder={handlePlaceOrder}
                    submitting={submitting}
                    disabled={!canPlaceOrder}
                />

            </div>

        </section>
    );
}