import {
    useState,
    useEffect,
    useRef,
} from "react";

import {
    Link,
    useParams,
    useNavigate,
} from "react-router-dom";

import {
    ArrowLeft,
    RefreshCw,
    ShoppingBag,
    MapPin,
    Banknote,
    AlertCircle,
    MessageSquare,
    Radio,
} from "lucide-react";

import toast from "react-hot-toast";

import OrderTimeline
    from "../../components/customer/OrderTimeline.jsx";

import OrderStatusBadge
    from "../../components/common/OrderStatusBadge.jsx";

import Loader
    from "../../components/common/Loader.jsx";

import EmptyState
    from "../../components/common/EmptyState.jsx";

import Button
    from "../../components/common/Button.jsx";

import {
    getCustomerOrderById,
} from "../../services/order.service.js";

import formatCurrency
    from "../../utils/formatCurrency.js";

import {
    formatDateTime,
} from "../../utils/formatDate.js";

import {
    ORDER_REFRESH_INTERVAL,
    TERMINAL_ORDER_STATUSES,
    PAYMENT_STATUS_CONFIG,
    PAYMENT_METHOD_LABELS,
} from "../../utils/constants.js";

export default function OrderDetails() {

    const { id } = useParams();

    return (
        <OrderDetailsContent
            key={id}
            id={id}
        />
    );
}

function OrderDetailsContent({ id }) {

    const navigate = useNavigate();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [refreshError, setRefreshError] = useState("");
    const [lastUpdated, setLastUpdated] = useState(null);
    const [refreshCount, setRefreshCount] = useState(0);

    const requestRef = useRef(0);

    const isTerminal =
        TERMINAL_ORDER_STATUSES.includes(
            order?.status
        );

    // Initial fetch and automatic polling.

    useEffect(() => {

        let active = true;
        let timer = null;
        let requestRunning = false;

        const fetchOrder = async (initial = false) => {

            if (!active || requestRunning) return;

            requestRunning = true;

            const requestId = ++requestRef.current;

            if (initial) {
                setLoading(true);
                setError("");
            } else {
                setRefreshing(true);
            }

            try {

                const data =
                    await getCustomerOrderById(id);

                if (
                    !active ||
                    requestId !== requestRef.current
                ) return;

                setOrder(data);
                setLastUpdated(new Date().toISOString());
                setError("");
                setRefreshError("");

                const terminal =
                    TERMINAL_ORDER_STATUSES.includes(
                        data.status
                    );

                const pendingPayment =
                    data.payments?.some(
                        (payment) =>
                            payment.payment_status === "pending" ||
                            payment.payment_status === "processing"
                    );

                // Continue polling delivered orders
                // until COD payment is confirmed.

                if (!terminal || pendingPayment) {

                    timer = window.setTimeout(
                        () => fetchOrder(false),
                        ORDER_REFRESH_INTERVAL
                    );

                }

            } catch (err) {

                if (!active) return;

                const message =
                    err.response?.data?.message ||
                    "Unable to fetch order details.";

                const status = err.response?.status;

                if (
                    initial ||
                    [401, 403, 404].includes(status)
                ) {

                    setError(message);

                } else {

                    setRefreshError(message);

                    timer = window.setTimeout(
                        () => fetchOrder(false),
                        ORDER_REFRESH_INTERVAL
                    );

                }

            } finally {

                requestRunning = false;

                if (active) {
                    setLoading(false);
                    setRefreshing(false);
                }

            }

        };

        fetchOrder(true);

        return () => {

            active = false;
            requestRef.current += 1;

            if (timer !== null) {
                window.clearTimeout(timer);
            }

        };

    }, [id, refreshCount]);

    const handleRefresh = () => {

        setRefreshCount(
            (previous) => previous + 1
        );

    };

    if (loading && !order) {

        return (
            <Loader message="Loading order details..." />
        );

    }

    if (error || !order) {

        return (
            <section className="mx-auto max-w-7xl px-6 py-16">

                <EmptyState
                    icon={AlertCircle}
                    title="Unable to load order"
                    description={
                        error || "Order not found."
                    }
                    actionLabel="Try Again"
                    onAction={handleRefresh}
                />

                <div className="mt-5 text-center">

                    <Button
                        variant="outline"
                        onClick={() => navigate("/orders")}
                    >
                        Back to My Orders
                    </Button>

                </div>

            </section>
        );
    }

    const address = order.delivery_address;

    const items = Array.isArray(order.items)
        ? order.items
        : [];

    const payments = Array.isArray(order.payments)
        ? order.payments
        : [];

    const isPolling =
        !isTerminal ||
        payments.some(
            (payment) =>
                ["pending", "processing"].includes(
                    payment.payment_status
                )
        );

    return (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

            {/* Back navigation */}

            <Link
                to="/orders"
                className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary"
            >
                <ArrowLeft size={18} />
                Back to My Orders
            </Link>

            {/* Page header */}

            <div className="mb-7 flex flex-wrap items-start justify-between gap-4">

                <div className="min-w-0">

                    <h1 className="text-3xl font-extrabold text-gray-900">
                        Order Details
                    </h1>

                    <p className="mt-2 break-all font-mono text-sm text-gray-500">
                        {order.order_number}
                    </p>

                    <p className="mt-2 text-sm text-gray-500">
                        Placed on {formatDateTime(order.created_at)}
                    </p>

                </div>

                <div className="flex flex-wrap items-center gap-3">

                    <OrderStatusBadge
                        status={order.status}
                    />

                    <Button
                        variant="outline"
                        onClick={handleRefresh}
                        disabled={loading || refreshing}
                    >
                        <RefreshCw
                            size={16}
                            className={
                                refreshing || loading
                                    ? "animate-spin"
                                    : ""
                            }
                        />
                        Refresh
                    </Button>

                </div>

            </div>

            {/* Tracking refresh information */}

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4">

                <div className="flex items-center gap-2 text-sm">

                    <Radio
                        size={18}
                        className={
                            isPolling
                                ? "text-green-600"
                                : "text-gray-400"
                        }
                    />

                    <span className="font-medium text-gray-700">

                        {isPolling
                            ? "Automatic updates every 15 seconds"
                            : "Order tracking completed"}

                    </span>

                </div>

                {lastUpdated && (
                    <p className="text-xs text-gray-500">
                        Last updated: {formatDateTime(lastUpdated)}
                    </p>
                )}

            </div>

            {refreshError && (
                <div
                    role="alert"
                    className="mb-6 rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800"
                >
                    Automatic refresh failed. Displaying
                    the last available order information.
                    {" "}{refreshError}
                </div>
            )}

            {/* Cancellation information */}

            {order.status === "cancelled" && (
                <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5">

                    <h2 className="font-bold text-red-700">
                        Order Cancelled
                    </h2>

                    <p className="mt-2 text-sm text-red-600">
                        {order.cancellation_reason ||
                            "This order has been cancelled."}
                    </p>

                    {order.cancelled_at && (
                        <p className="mt-2 text-xs text-red-600">
                            {formatDateTime(order.cancelled_at)}
                        </p>
                    )}

                </div>
            )}

            {/* Main layout */}

            <div className="grid items-start gap-6 lg:grid-cols-3">

                <div className="space-y-6 lg:col-span-2">

                    {/* Purchased items */}

                    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

                        <div className="mb-5 flex items-center gap-3">

                            <ShoppingBag
                                size={23}
                                className="text-primary"
                            />

                            <h2 className="text-xl font-bold text-gray-900">
                                Ordered Items
                            </h2>

                        </div>

                        <div className="divide-y divide-gray-100">

                            {items.map((item) => (

                                <div
                                    key={item.id}
                                    className="flex items-center justify-between gap-4 py-4"
                                >

                                    <div>

                                        <p className="font-semibold text-gray-900">
                                            {item.item_name}
                                        </p>

                                        <p className="mt-1 text-sm text-gray-500">

                                            {item.quantity} ×{" "}
                                            {formatCurrency(item.unit_price)}

                                        </p>

                                    </div>

                                    <p className="font-bold text-gray-900">
                                        {formatCurrency(item.total_price)}
                                    </p>

                                </div>

                            ))}

                        </div>

                    </section>

                    {/* Delivery address */}

                    {address && (
                        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

                            <div className="mb-5 flex items-center gap-3">

                                <MapPin
                                    size={23}
                                    className="text-primary"
                                />

                                <h2 className="text-xl font-bold text-gray-900">
                                    Delivery Address
                                </h2>

                            </div>

                            <div className="space-y-2 text-sm text-gray-600">

                                <p className="font-bold text-gray-900">
                                    {address.full_name}
                                </p>

                                <p>{address.address_line1}</p>

                                {address.address_line2 && (
                                    <p>{address.address_line2}</p>
                                )}

                                {address.landmark && (
                                    <p>
                                        Landmark: {address.landmark}
                                    </p>
                                )}

                                <p>
                                    {address.city}, {address.state}
                                    {" - "}{address.pincode}
                                </p>

                                <p>Phone: {address.phone}</p>

                            </div>

                        </section>
                    )}

                    {/* Customer note */}

                    {order.customer_note && (
                        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

                            <div className="mb-3 flex items-center gap-3">

                                <MessageSquare
                                    size={22}
                                    className="text-primary"
                                />

                                <h2 className="font-bold text-gray-900">
                                    Delivery Instructions
                                </h2>

                            </div>

                            <p className="whitespace-pre-wrap break-words text-sm text-gray-600">
                                {order.customer_note}
                            </p>

                        </section>
                    )}

                    {/* Payment information */}

                    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

                        <div className="mb-5 flex items-center gap-3">

                            <Banknote
                                size={23}
                                className="text-primary"
                            />

                            <h2 className="text-xl font-bold text-gray-900">
                                Payment Details
                            </h2>

                        </div>

                        {payments.length === 0 && (
                            <p className="text-sm text-gray-500">
                                No payment records available.
                            </p>
                        )}

                        {payments.map((payment) => {

                            const config =
                                PAYMENT_STATUS_CONFIG[
                                    payment.payment_status
                                ];

                            return (
                                <div
                                    key={payment.id}
                                    className="mb-3 space-y-3 rounded-xl border border-gray-100 p-4"
                                >

                                    <div className="flex flex-wrap justify-between gap-3">

                                        <span className="text-sm text-gray-500">
                                            Payment Method
                                        </span>

                                        <span className="text-sm font-semibold">
                                            {PAYMENT_METHOD_LABELS[
                                                payment.payment_method
                                            ] || payment.payment_method}
                                        </span>

                                    </div>

                                    <div className="flex items-center justify-between gap-3">

                                        <span className="text-sm text-gray-500">
                                            Payment Status
                                        </span>

                                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                            config?.className ||
                                            "bg-gray-100 text-gray-700"
                                        }`}>
                                            {config?.label ||
                                                payment.payment_status}
                                        </span>

                                    </div>

                                    <div className="flex justify-between">

                                        <span className="text-sm text-gray-500">
                                            Amount
                                        </span>

                                        <span className="font-bold">
                                            {formatCurrency(payment.amount)}
                                        </span>

                                    </div>

                                    {payment.paid_at && (
                                        <p className="text-xs text-gray-500">
                                            Paid on: {formatDateTime(payment.paid_at)}
                                        </p>
                                    )}

                                </div>
                            );
                        })}

                    </section>

                </div>

                {/* Right column */}

                <div className="space-y-6">

                    <OrderTimeline
                        status={order.status}
                        history={order.status_history || []}
                    />

                    {/* Price summary */}

                    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

                        <h2 className="mb-5 text-xl font-bold text-gray-900">
                            Price Summary
                        </h2>

                        <div className="space-y-4 text-sm">

                            <div className="flex justify-between">

                                <span className="text-gray-500">
                                    Original Subtotal
                                </span>

                                <span className="font-medium">
                                    {formatCurrency(order.subtotal)}
                                </span>

                            </div>

                            <div className="flex justify-between">

                                <span className="text-gray-500">
                                    Discount
                                </span>

                                <span className="font-medium text-green-600">
                                    -{formatCurrency(order.discount_amount)}
                                </span>

                            </div>

                            <div className="flex justify-between">

                                <span className="text-gray-500">
                                    Delivery Fee
                                </span>

                                <span className="font-medium">

                                    {Number(order.delivery_fee) === 0
                                        ? "FREE"
                                        : formatCurrency(order.delivery_fee)}

                                </span>

                            </div>

                            <div className="flex justify-between">

                                <span className="text-gray-500">
                                    Tax
                                </span>

                                <span className="font-medium">
                                    {formatCurrency(order.tax_amount)}
                                </span>

                            </div>

                            <div className="flex items-center justify-between border-t border-gray-200 pt-4">

                                <span className="font-bold text-gray-900">
                                    Total Amount
                                </span>

                                <span className="text-2xl font-extrabold text-primary">
                                    {formatCurrency(order.total_amount)}
                                </span>

                            </div>

                        </div>

                    </section>

                    <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => {
                            navigate("/menu");
                            toast.dismiss();
                        }}
                    >
                        Continue Shopping
                    </Button>

                </div>

            </div>

        </section>
    );
}