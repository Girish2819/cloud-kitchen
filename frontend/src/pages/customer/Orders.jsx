import {
    useState,
    useEffect,
} from "react";

import {
    useNavigate,
    useSearchParams,
} from "react-router-dom";

import {
    ShoppingBag,
    RefreshCw,
    AlertCircle,
    Filter,
} from "lucide-react";

import OrderCard
    from "../../components/customer/OrderCard.jsx";

import Loader
    from "../../components/common/Loader.jsx";

import EmptyState
    from "../../components/common/EmptyState.jsx";

import Pagination
    from "../../components/common/Pagination.jsx";

import Button
    from "../../components/common/Button.jsx";

import {
    getCustomerOrders,
} from "../../services/order.service.js";

import {
    ORDER_STATUS_FILTERS,
} from "../../utils/constants.js";

const PAGE_SIZE = 6;

export default function Orders() {

    const navigate = useNavigate();

    const [searchParams, setSearchParams] =
        useSearchParams();

    const [orders, setOrders] = useState([]);

    const [pagination, setPagination] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [refreshCount, setRefreshCount] =
        useState(0);

    // Read filters from URL.

    const requestedStatus =
        searchParams.get("status") || "";

    const status = ORDER_STATUS_FILTERS.some(
        (filter) => filter.value === requestedStatus
    )
        ? requestedStatus
        : "";

    const requestedPage = Number(
        searchParams.get("page") || 1
    );

    const page =
        Number.isSafeInteger(requestedPage) &&
        requestedPage >= 1 &&
        requestedPage <= 1000000
            ? requestedPage
            : 1;

    // Fetch customer orders.

    useEffect(() => {

        let active = true;

        const fetchOrders = async () => {

            setLoading(true);
            setError("");

            try {

                const params = {
                    page,
                    limit: PAGE_SIZE,
                };

                if (status) {
                    params.status = status;
                }

                const result =
                    await getCustomerOrders(params);

                if (!active) return;

                setOrders(
                    Array.isArray(result.orders)
                        ? result.orders
                        : []
                );

                setPagination(result.pagination);

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        "Unable to fetch your orders."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        fetchOrders();

        return () => {
            active = false;
        };

    }, [page, status, refreshCount]);

    // Change status filter.

    const handleStatusChange = (newStatus) => {

        const params = new URLSearchParams();

        if (newStatus) {
            params.set("status", newStatus);
        }

        params.set("page", "1");

        setSearchParams(params);

    };

    // Change current page.

    const handlePageChange = (newPage) => {

        const params =
            new URLSearchParams(searchParams);

        params.set("page", String(newPage));

        setSearchParams(params);

    };

    // Refresh order history.

    const handleRefresh = () => {

        setRefreshCount(
            (previous) => previous + 1
        );

    };

    return (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

            {/* Page header */}

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

                <div>

                    <div className="flex items-center gap-3">

                        <div className="rounded-xl bg-primary-light p-3 text-primary">

                            <ShoppingBag size={28} />

                        </div>

                        <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">

                            My Orders

                        </h1>

                    </div>

                    <p className="mt-3 text-gray-500">

                        View your order history and track your deliveries.

                    </p>

                </div>

                <Button
                    variant="outline"
                    onClick={handleRefresh}
                    disabled={loading}
                >

                    <RefreshCw
                        size={17}
                        className={
                            loading ? "animate-spin" : ""
                        }
                    />

                    Refresh Orders

                </Button>

            </div>

            {/* Order filters */}

            <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5">

                <div className="mb-4 flex items-center gap-2">

                    <Filter
                        size={18}
                        className="text-primary"
                    />

                    <h2 className="font-bold text-gray-900">

                        Filter Orders

                    </h2>

                </div>

                <div className="flex flex-wrap gap-2">

                    {ORDER_STATUS_FILTERS.map(
                        (filter) => (

                            <button
                                key={filter.value}
                                type="button"
                                aria-pressed={
                                    status === filter.value
                                }
                                onClick={() =>
                                    handleStatusChange(
                                        filter.value
                                    )
                                }
                                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                                    status === filter.value
                                        ? "bg-primary text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-orange-50 hover:text-primary"
                                }`}
                            >

                                {filter.label}

                            </button>

                        )
                    )}

                </div>

            </div>

            {/* Loading state */}

            {loading ? (

                <Loader message="Fetching your orders..." />

            ) : error ? (

                <EmptyState
                    icon={AlertCircle}
                    title="Unable to load orders"
                    description={error}
                    actionLabel="Try Again"
                    onAction={handleRefresh}
                />

            ) : orders.length === 0 ? (

                <EmptyState
                    icon={ShoppingBag}
                    title="No orders found"
                    description={
                        status
                            ? "You do not have any orders with this status."
                            : "You haven't placed any orders yet. Explore our menu and order your favourite food."
                    }
                    actionLabel={
                        status
                            ? "View All Orders"
                            : page > 1
                                ? "Return to First Page"
                                : "Explore Menu"
                    }
                    onAction={() => {

                        if (status || page > 1) {

                            handleStatusChange("");

                        } else {

                            navigate("/menu");

                        }

                    }}
                />

            ) : (

                <>

                    {/* Results count */}

                    <div className="mb-5 flex items-center justify-between">

                        <p className="text-sm text-gray-500">

                            Showing {orders.length} of{" "}
                            {pagination?.total ?? orders.length} orders

                        </p>

                    </div>

                    {/* Order cards */}

                    <div className="grid gap-5 lg:grid-cols-2">

                        {orders.map((order) => (

                            <OrderCard
                                key={order.id}
                                order={order}
                            />

                        ))}

                    </div>

                    {/* Pagination */}

                    {pagination?.totalPages > 1 && (

                        <div className="mt-8">

                            <Pagination
                                page={page}
                                totalPages={
                                    pagination.totalPages
                                }
                                onPageChange={
                                    handlePageChange
                                }
                                disabled={loading}
                            />

                        </div>

                    )}

                </>

            )}

        </section>
    );
}