import {
    useState,
    useEffect,
} from "react";

import {
    Link,
    useParams,
} from "react-router-dom";

import {
    ArrowLeft,
    RefreshCw,
    ShoppingBag,
    ClipboardCheck,
    AlertCircle,
    Lock,
    History,
} from "lucide-react";

import {
    getAdminOrderById,
} from "../../services/order.service.js";

import {
    getOrderActions,
} from "../../utils/orderTransitions.js";

import AdminOrderInformation from "../../components/admin/AdminOrderInformation.jsx";
import AdminOrderItems from "../../components/admin/AdminOrderItems.jsx";
import AdminOrderPayment from "../../components/admin/AdminOrderPayment.jsx";
import OrderStatusUpdateModal from "../../components/admin/OrderStatusUpdateModal.jsx";

import OrderTimeline from "../../components/customer/OrderTimeline.jsx";

import OrderStatusBadge from "../../components/common/OrderStatusBadge.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";

import formatDateTime from "../../utils/formatDate.js";

function OrderDetailsContent({ id }) {

    const [order, setOrder] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [refreshCount, setRefreshCount] =
        useState(0);

    const [statusModalOpen, setStatusModalOpen] =
        useState(false);

    const [lastUpdated, setLastUpdated] =
        useState(null);

    useEffect(() => {

        let active = true;

        const fetchOrder = async () => {

            setLoading(true);
            setError("");

            try {

                const data = await getAdminOrderById(id);

                if (!active) return;

                setOrder(data);

                setLastUpdated(
                    new Date().toISOString()
                );

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        "Unable to load order details."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }
        };

        fetchOrder();

        return () => {
            active = false;
        };

    }, [id, refreshCount]);

    const refreshOrder = () => {

        setRefreshCount(
            (previous) => previous + 1
        );

    };

    const handleStatusUpdated = (updatedOrder) => {

        setOrder(updatedOrder);

        setStatusModalOpen(false);

        setLastUpdated(
            new Date().toISOString()
        );

        refreshOrder();

    };

    const handlePaymentUpdated = () => {

        refreshOrder();

    };

    if (loading && !order) {

        return (
            <Loader message="Loading order details..." />
        );

    }

    if (!order) {

        return (
            <section className="space-y-4">

                <Link
                    to="/admin/orders"
                    className="inline-flex items-center gap-2 text-sm font-medium text-primary"
                >

                    <ArrowLeft size={18} />

                    Back to Orders

                </Link>

                <div className="space-y-4 rounded-2xl border border-red-100 bg-red-50 p-6 text-red-700">

                    <AlertCircle size={30} />

                    <p>
                        {error || "Order not found."}
                    </p>

                    <Button
                        variant="outline"
                        onClick={refreshOrder}
                    >
                        Try Again
                    </Button>

                </div>

            </section>
        );
    }

    const actions = getOrderActions(order.status);

    return (
        <section className="space-y-6">

            {/* Back navigation */}

            <Link
                to="/admin/orders"
                className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-primary"
            >

                <ArrowLeft size={18} />

                Back to Orders

            </Link>

            {/* Order header */}

            <div className="flex flex-wrap items-start justify-between gap-4">

                <div>

                    <div className="flex flex-wrap items-center gap-3">

                        <ShoppingBag
                            size={30}
                            className="text-primary"
                        />

                        <h1 className="text-3xl font-extrabold text-gray-900">

                            Order #{order.id}

                        </h1>

                        <OrderStatusBadge
                            status={order.status}
                        />

                    </div>

                    <p className="mt-2 break-all text-sm text-gray-500">
                        {order.order_number}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">

                        Placed on{" "}
                        {formatDateTime(order.created_at)}

                    </p>

                </div>

                <Button
                    variant="outline"
                    onClick={refreshOrder}
                    disabled={loading || statusModalOpen}
                >

                    <RefreshCw
                        size={18}
                        className={
                            loading ? "animate-spin" : ""
                        }
                    />

                    Refresh

                </Button>

            </div>

            {/* Last update */}

            <p className="text-xs text-gray-500">

                Last updated:{" "}
                {formatDateTime(lastUpdated)}

            </p>

            {/* Refresh errors */}

            {error && (

                <div
                    role="alert"
                    className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700"
                >

                    <AlertCircle size={20} />

                    {error}

                </div>

            )}

            {/* Cancellation information */}

            {order.status === "cancelled" && (

                <div className="space-y-2 rounded-xl border border-red-100 bg-red-50 p-5">

                    <h2 className="font-bold text-red-700">
                        Order Cancelled
                    </h2>

                    <p className="text-sm text-red-600">

                        {order.cancellation_reason ||
                            "No cancellation reason provided."}

                    </p>

                    <p className="text-xs text-red-500">

                        Cancelled at:{" "}
                        {formatDateTime(order.cancelled_at)}

                    </p>

                </div>

            )}

            {/* Status management */}

            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

                <div>

                    <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">

                        <ClipboardCheck
                            size={22}
                            className="text-primary"
                        />

                        Order Status Management

                    </h2>

                    <p className="mt-2 text-sm text-gray-500">

                        {actions.length > 0
                            ? "Update the order to its next valid status."
                            : "This order has reached its final status."}

                    </p>

                </div>

                {actions.length > 0 ? (

                    <Button
                        onClick={() =>
                            setStatusModalOpen(true)
                        }
                        disabled={loading || Boolean(error)}
                    >

                        <ClipboardCheck size={18} />

                        Update Status

                    </Button>

                ) : (

                    <div className="flex items-center gap-2 rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-500">

                        <Lock size={17} />

                        Status Locked

                    </div>

                )}

            </section>

            {/* Customer and address */}

            <AdminOrderInformation order={order} />

            {/* Ordered food and pricing */}

            <AdminOrderItems order={order} />

            {/* Timeline and payments */}

            <div className="grid items-start gap-5 xl:grid-cols-2">

                <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

                    <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">

                        <History
                            size={22}
                            className="text-primary"
                        />

                        Order Status History

                    </h2>

                    <OrderTimeline
                        status={order.status}
                        history={order.status_history || []}
                    />

                </section>

                <AdminOrderPayment
                    order={order}
                    onPaymentUpdated={handlePaymentUpdated}
                    disabled={
                        loading ||
                        Boolean(error) ||
                        statusModalOpen
                    }
                />

            </div>

            {/* Status update modal */}

            {statusModalOpen && (

                <OrderStatusUpdateModal
                    key={`${order.id}-${order.status}`}
                    order={order}
                    onClose={() =>
                        setStatusModalOpen(false)
                    }
                    onUpdated={handleStatusUpdated}
                />

            )}

        </section>
    );
}

export default function OrderDetails() {

    const { id } = useParams();

    return (
        <OrderDetailsContent
            key={id}
            id={id}
        />
    );
}