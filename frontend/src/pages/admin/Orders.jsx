import {
    useState,
    useEffect,
} from "react";

import {
    ShoppingBag,
    Clock,
    CheckCircle2,
    XCircle,
    ChefHat,
    Truck,
    PackageCheck,
    RefreshCw,
    AlertCircle,
    ClipboardCheck,
} from "lucide-react";

import {
    getAdminOrders,
} from "../../services/order.service.js";

import {
    getOrderStats,
} from "../../services/dashboard.service.js";

import {
    ORDER_REFRESH_INTERVAL,
} from "../../utils/constants.js";

import StatCard from "../../components/admin/StatCard.jsx";
import AdminOrderTable from "../../components/admin/AdminOrderTable.jsx";
import OrderFilters from "../../components/admin/OrderFilters.jsx";

import Button from "../../components/common/Button.jsx";
import Pagination from "../../components/common/Pagination.jsx";

import formatDateTime from "../../utils/formatDate.js";

const PAGE_SIZE = 10;

const INITIAL_FILTERS = {
    search: "",
    status: "",
};

const INITIAL_PAGINATION = {
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
};

const STAT_CARDS = [
    {
        title: "Total Orders",
        key: "total_orders",
        icon: ShoppingBag,
        color: "orange",
    },
    {
        title: "Pending",
        key: "pending_orders",
        icon: Clock,
        color: "yellow",
    },
    {
        title: "Confirmed",
        key: "confirmed_orders",
        icon: ClipboardCheck,
        color: "blue",
    },
    {
        title: "Preparing",
        key: "preparing_orders",
        icon: ChefHat,
        color: "orange",
    },
    {
        title: "Ready",
        key: "ready_orders",
        icon: PackageCheck,
        color: "purple",
    },
    {
        title: "Out for Delivery",
        key: "out_for_delivery_orders",
        icon: Truck,
        color: "blue",
    },
    {
        title: "Delivered",
        key: "delivered_orders",
        icon: CheckCircle2,
        color: "green",
    },
    {
        title: "Cancelled",
        key: "cancelled_orders",
        icon: XCircle,
        color: "red",
    },
];

export default function Orders() {

    const [orders, setOrders] = useState([]);

    const [stats, setStats] = useState(null);

    const [filters, setFilters] =
        useState(INITIAL_FILTERS);

    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    const [page, setPage] = useState(1);

    const [pagination, setPagination] =
        useState(INITIAL_PAGINATION);

    const [loading, setLoading] =
        useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] =
        useState("");

    const [statsError, setStatsError] =
        useState("");

    const [refreshCount, setRefreshCount] =
        useState(0);

    const [lastUpdated, setLastUpdated] =
        useState(null);

    // ==============================
    // Debounced search
    // ==============================

    useEffect(() => {

        const timer = setTimeout(() => {

            setDebouncedSearch(
                filters.search.trim()
            );

        }, 350);

        return () => clearTimeout(timer);

    }, [filters.search]);

    // ==============================
    // Fetch orders and statistics
    // ==============================

    const selectedStatus = filters.status;

    useEffect(() => {

        let active = true;
        let timer = null;

        const fetchData = async (
            background = false
        ) => {

            if (background) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");
            setStatsError("");

            const params = {
                page,
                limit: PAGE_SIZE,
            };

            if (selectedStatus) {
                params.status = selectedStatus;
            }

            if (debouncedSearch) {
                params.search = debouncedSearch;
            }

            try {

                const [
                    ordersResult,
                    statsResult,
                ] = await Promise.allSettled([

                    getAdminOrders(params),
                    getOrderStats(),

                ]);

                if (!active) return;

                if (
                    ordersResult.status === "fulfilled"
                ) {

                    const result = ordersResult.value;

                    const lastPage = Math.max(
                        1,
                        Number(
                            result.pagination?.totalPages || 0
                        )
                    );

                    if (page > lastPage) {

                        setPage(lastPage);
                        return;

                    }

                    setOrders(
                        Array.isArray(result.orders)
                            ? result.orders
                            : []
                    );

                    setPagination(
                        result.pagination ||
                        INITIAL_PAGINATION
                    );

                    setLastUpdated(
                        new Date().toISOString()
                    );

                } else {

                    setError(
                        ordersResult.reason
                            ?.response?.data?.message ||
                        "Unable to load orders."
                    );

                }

                if (
                    statsResult.status === "fulfilled"
                ) {

                    setStats(statsResult.value);

                } else {

                    setStatsError(
                        statsResult.reason
                            ?.response?.data?.message ||
                        "Unable to load order statistics."
                    );

                }

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        "Unable to load order management data."
                    );

                }

            } finally {

                if (active) {

                    setLoading(false);
                    setRefreshing(false);

                    // Schedule only after the current
                    // request finishes.

                    timer = setTimeout(() => {

                        fetchData(true);

                    }, ORDER_REFRESH_INTERVAL);

                }

            }
        };

        fetchData();

        return () => {

            active = false;

            if (timer) {
                clearTimeout(timer);
            }

        };

    }, [
        page,
        selectedStatus,
        debouncedSearch,
        refreshCount,
    ]);

    // ==============================
    // Filter changes
    // ==============================

    const handleFilterChange = (
        name,
        value
    ) => {

        setFilters((previous) => ({
            ...previous,
            [name]: value,
        }));

        setPage(1);
    };

    const resetFilters = () => {

        setFilters(INITIAL_FILTERS);
        setDebouncedSearch("");
        setPage(1);

    };

    // ==============================
    // Manual refresh
    // ==============================

    const refreshOrders = () => {

        setRefreshCount(
            (previous) => previous + 1
        );

    };

    const searchPending =
        filters.search.trim() !== debouncedSearch;

    const tableLoading =
        loading || searchPending;

    const activeOrders =
        Number(stats?.pending_orders || 0) +
        Number(stats?.confirmed_orders || 0) +
        Number(stats?.preparing_orders || 0) +
        Number(stats?.ready_orders || 0) +
        Number(stats?.out_for_delivery_orders || 0);

    return (
        <section className="space-y-6">

            {/* Page header */}

            <div className="flex flex-wrap items-start justify-between gap-4">

                <div>

                    <h1 className="text-3xl font-extrabold text-gray-900">
                        Order Management
                    </h1>

                    <p className="mt-2 text-sm text-gray-500">
                        Monitor and manage all customer orders.
                    </p>

                </div>

                <Button
                    variant="outline"
                    onClick={refreshOrders}
                    disabled={loading || refreshing}
                >

                    <RefreshCw
                        size={18}
                        className={
                            loading || refreshing
                                ? "animate-spin"
                                : ""
                        }
                    />

                    Refresh Orders

                </Button>

            </div>

            {/* Auto refresh information */}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-100 bg-green-50 p-4">

                <div className="flex items-center gap-3">

                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-green-500" />

                    <div>

                        <p className="text-sm font-semibold text-green-800">
                            Automatic Refresh Enabled
                        </p>

                        <p className="mt-1 text-xs text-green-700">
                            Orders refresh approximately every{" "}
                            {ORDER_REFRESH_INTERVAL / 1000} seconds.
                        </p>

                    </div>

                </div>

                <p className="text-xs text-green-700">

                    {refreshing
                        ? "Refreshing..."
                        : lastUpdated
                            ? `Last updated: ${formatDateTime(lastUpdated)}`
                            : "Waiting for order data..."}

                </p>

            </div>

            {/* Error messages */}

            {(error || statsError) && (

                <div
                    role="alert"
                    className="space-y-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
                >

                    <div className="flex items-start gap-3">

                        <AlertCircle
                            size={20}
                            className="shrink-0"
                        />

                        <div>

                            {error && <p>{error}</p>}

                            {statsError && (
                                <p>{statsError}</p>
                            )}

                        </div>

                    </div>

                    <Button
                        variant="outline"
                        onClick={refreshOrders}
                        disabled={loading || refreshing}
                    >
                        Try Again
                    </Button>

                </div>

            )}

            {/* Global statistics */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                {STAT_CARDS.map((card) => (

                    <StatCard
                        key={card.key}
                        title={card.title}
                        value={stats?.[card.key] ?? "—"}
                        icon={card.icon}
                        color={card.color}
                        loading={loading && !stats}
                    />

                ))}

            </div>

            {/* Active orders summary */}

            {stats && (

                <div className="flex items-center justify-between rounded-xl border border-orange-100 bg-orange-50 p-4">

                    <div className="flex items-center gap-3">

                        <ChefHat
                            size={26}
                            className="text-primary"
                        />

                        <div>

                            <p className="font-semibold text-gray-900">
                                Active Kitchen Orders
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                                Pending through out for delivery
                            </p>

                        </div>

                    </div>

                    <p className="text-3xl font-bold text-primary">
                        {activeOrders}
                    </p>

                </div>

            )}

            {/* Search and filters */}

            <OrderFilters
                filters={filters}
                onChange={handleFilterChange}
                onReset={resetFilters}
            />

            {/* Matching records */}

            {!tableLoading && !error && (

                <p className="text-sm text-gray-500">

                    {pagination.total} matching orders

                </p>

            )}

            {/* Orders table */}

            <AdminOrderTable
                orders={orders}
                loading={tableLoading}
                disabled={Boolean(error)}
            />

            {/* Pagination */}

            {!error &&
                pagination.totalPages > 1 && (

                <Pagination
                    page={page}
                    totalPages={pagination.totalPages}
                    onPageChange={setPage}
                    disabled={tableLoading}
                />

            )}

        </section>
    );
}