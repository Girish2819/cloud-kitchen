import {
    useState,
    useEffect,
} from "react";

import {
    Link,
    useParams,
    useLocation,
    useNavigate,
} from "react-router-dom";

import {
    CheckCircle2,
    ShoppingBag,
    MapPin,
    Banknote,
    ArrowRight,
    AlertCircle,
    PackageCheck,
} from "lucide-react";

import Loader from "../../components/common/Loader.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";

import {
    getCustomerOrderById,
} from "../../services/order.service.js";

import formatCurrency
    from "../../utils/formatCurrency.js";

export default function OrderSuccess() {

    const { id } = useParams();

    return (
        <OrderSuccessContent
            key={id}
            id={id}
        />
    );
}

function OrderSuccessContent({ id }) {

    const location = useLocation();
    const navigate = useNavigate();

    const initialOrder =
        String(location.state?.order?.id) === String(id)
            ? location.state.order
            : null;

    const [order, setOrder] =
        useState(initialOrder);

    const [loading, setLoading] =
        useState(!initialOrder);

    const [error, setError] =
        useState("");

    const [retryCount, setRetryCount] =
        useState(0);

    // Fetch authoritative order details.

    useEffect(() => {

        let active = true;

        const fetchOrder = async () => {

            setLoading(true);
            setError("");

            try {

                const data =
                    await getCustomerOrderById(id);

                if (active) {
                    setOrder(data);
                }

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        "Unable to fetch order details."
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

    }, [id, retryCount]);

    if (loading) {

        return (
            <Loader message="Loading order confirmation..." />
        );

    }

    if (error || !order) {

        return (
            <section className="mx-auto max-w-7xl px-6 py-16">

                <EmptyState
                    icon={AlertCircle}
                    title="Unable to load order"
                    description={
                        error ||
                        "Order details were not found."
                    }
                    actionLabel="Try Again"
                    onAction={() =>
                        setRetryCount(
                            (previous) => previous + 1
                        )
                    }
                />

                <div className="mt-6 text-center">

                    <Link
                        to="/"
                        className="font-semibold text-primary"
                    >

                        Return to Home

                    </Link>

                </div>

            </section>
        );

    }

    const address = order.delivery_address;

    const payment = order.payments?.[0];

    const isCancelled =
        order.status === "cancelled";

    const isDelivered =
        order.status === "delivered";

    return (
        <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">

            <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">

                {/* Confirmation header */}

                <div className={`px-6 py-10 text-center ${
                    isCancelled
                        ? "bg-red-50"
                        : "bg-green-50"
                }`}>

                    <div className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-white shadow-sm ${
                        isCancelled
                            ? "text-red-600"
                            : "text-green-600"
                    }`}>

                        {isCancelled ? (

                            <AlertCircle size={52} />

                        ) : (

                            <CheckCircle2 size={52} />

                        )}

                    </div>

                    <h1 className="mt-6 text-3xl font-extrabold text-gray-900">

                        {isCancelled
                            ? "Order Cancelled"
                            : isDelivered
                                ? "Order Delivered"
                                : "Order Placed Successfully!"}

                    </h1>

                    <p className="mx-auto mt-3 max-w-md text-gray-600">

                        {isCancelled
                            ? "This order has been cancelled."
                            : isDelivered
                                ? "Your order has been delivered. Thank you for ordering!"
                                : "Thank you for ordering with Cloud Kitchen. Your order has been received."}

                    </p>

                </div>

                <div className="space-y-6 p-6 sm:p-8">

                    {/* Order number */}

                    <div className="rounded-xl bg-gray-50 p-5 text-center">

                        <p className="text-sm font-medium text-gray-500">

                            Order Number

                        </p>

                        <p className="mt-2 break-all font-mono text-sm font-bold text-gray-900 sm:text-base">

                            {order.order_number}

                        </p>

                    </div>

                    {/* Order details */}

                    <div className="grid gap-4 sm:grid-cols-2">

                        <div className="rounded-xl border border-gray-200 p-4">

                            <div className="flex items-center gap-2 text-gray-500">

                                <PackageCheck size={19} />

                                <span className="text-sm">
                                    Order Status
                                </span>

                            </div>

                            <p className="mt-3 font-bold capitalize text-gray-900">

                                {order.status.replaceAll("_", " ")}

                            </p>

                        </div>

                        <div className="rounded-xl border border-gray-200 p-4">

                            <div className="flex items-center gap-2 text-gray-500">

                                <Banknote size={19} />

                                <span className="text-sm">
                                    Order Amount
                                </span>

                            </div>

                            <p className="mt-3 text-xl font-extrabold text-primary">

                                {formatCurrency(
                                    order.total_amount
                                )}

                            </p>

                        </div>

                    </div>

                    {/* Delivery address */}

                    {address && (

                        <div className="rounded-xl border border-gray-200 p-5">

                            <div className="mb-4 flex items-center gap-2">

                                <MapPin
                                    size={21}
                                    className="text-primary"
                                />

                                <h2 className="font-bold text-gray-900">

                                    Delivery Address

                                </h2>

                            </div>

                            <div className="space-y-2 text-sm text-gray-600">

                                <p className="font-bold text-gray-900">

                                    {address.full_name}

                                </p>

                                <p>

                                    {address.address_line1}

                                    {address.address_line2 &&
                                        `, ${address.address_line2}`}

                                </p>

                                {address.landmark && (

                                    <p>

                                        Landmark: {address.landmark}

                                    </p>

                                )}

                                <p>

                                    {address.city}, {address.state} - {address.pincode}

                                </p>

                                <p>

                                    Phone: {address.phone}

                                </p>

                            </div>

                        </div>

                    )}

                    {/* Payment information */}

                    <div className="rounded-xl border border-gray-200 p-5">

                        <div className="mb-4 flex items-center gap-2">

                            <Banknote
                                size={21}
                                className="text-primary"
                            />

                            <h2 className="font-bold text-gray-900">

                                Payment Details

                            </h2>

                        </div>

                        <div className="space-y-3 text-sm">

                            <div className="flex justify-between gap-3">

                                <span className="text-gray-500">

                                    Payment Method

                                </span>

                                <span className="font-semibold">

                                    {payment?.payment_method === "cod"
                                        ? "Cash on Delivery"
                                        : payment?.payment_method || "Unavailable"}

                                </span>

                            </div>

                            <div className="flex justify-between gap-3">

                                <span className="text-gray-500">

                                    Payment Status

                                </span>

                                <span className={`font-semibold capitalize ${
                                    payment?.payment_status === "paid"
                                        ? "text-green-600"
                                        : "text-gray-700"
                                }`}>

                                    {payment?.payment_status?.replaceAll("_", " ") ||
                                        "Unavailable"}

                                </span>

                            </div>

                            <div className="flex justify-between gap-3 border-t border-gray-100 pt-3">

                                <span className="font-bold">

                                    Total Amount

                                </span>

                                <span className="font-extrabold text-primary">

                                    {formatCurrency(
                                        order.total_amount
                                    )}

                                </span>

                            </div>

                        </div>

                    </div>

                    {/* Navigation buttons */}
                                    <Link
    to={`/orders/${order.id}`}
    className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-4 font-bold text-white transition hover:bg-primary-dark"
>
    <PackageCheck size={20} />

    View Order Details

    <ArrowRight size={18} />
</Link>

<Link
    to="/orders"
    className="block text-center text-sm font-semibold text-primary hover:underline"
>
    View All My Orders
</Link>
                    <div className="grid gap-3 sm:grid-cols-2">

                        <button
                            type="button"
                            onClick={() => navigate("/menu")}
                            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-4 font-bold text-white hover:bg-primary-dark"
                        >

                            <ShoppingBag size={19} />

                            Continue Shopping

                        </button>

                        <Link
                            to="/"
                            className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 py-4 font-bold text-gray-700 hover:bg-gray-50"
                        >

                            Back to Home

                            <ArrowRight size={18} />

                        </Link>

                    </div>

                </div>

            </div>

        </section>
    );
}