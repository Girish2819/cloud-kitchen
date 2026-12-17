import {
    useEffect,
    useState,
} from "react";

import {
    Wallet,
    Clock,
    CheckCircle,
    XCircle,
    Hourglass,
    RotateCcw,
    RefreshCw,
    AlertCircle,
    Receipt,
} from "lucide-react";

import StatCard
    from "../../components/admin/StatCard.jsx";

import AdminPaymentTable
    from "../../components/admin/AdminPaymentTable.jsx";

import PaymentFilters
    from "../../components/admin/PaymentFilters.jsx";

import PaymentDetailsModal
    from "../../components/admin/PaymentDetailsModal.jsx";

import Pagination
    from "../../components/common/Pagination.jsx";

import { getAdminPayments }
    from "../../services/payment.service.js";

import { getRevenueStats }
    from "../../services/dashboard.service.js";

import formatCurrency
    from "../../utils/formatCurrency.js";

import { formatDateTime }
    from "../../utils/formatDate.js";


// ===============================
// CONSTANTS
// ===============================

const PAGE_SIZE = 10;

const REFRESH_INTERVAL = 15000;

const INITIAL_FILTERS = {
    search: "",
    status: "",
    paymentMethod: "",
};

const INITIAL_PAGINATION = {
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
};


// ===============================
// ADMIN PAYMENTS PAGE
// ===============================

export default function Payments() {

    // Payment records

    const [payments, setPayments] = useState([]);

    const [stats, setStats] = useState(null);


    // Filters

    const [filters, setFilters] = useState(
        INITIAL_FILTERS
    );

    const [debouncedSearch, setDebouncedSearch] =
        useState("");


    // Pagination

    const [page, setPage] = useState(1);

    const [pagination, setPagination] =
        useState(INITIAL_PAGINATION);


    // Loading and error states

    const [loading, setLoading] = useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] = useState("");

    const [statsError, setStatsError] =
        useState("");


    // Refresh controls

    const [refreshCount, setRefreshCount] =
        useState(0);

    const [lastUpdated, setLastUpdated] =
        useState(null);


    // Payment details modal

    const [selectedPayment, setSelectedPayment] =
        useState(null);


    // ===============================
    // DEBOUNCED SEARCH
    // ===============================

    useEffect(() => {

        const timer = setTimeout(() => {

            setDebouncedSearch(
                filters.search.trim()
            );

        }, 350);

        return () => clearTimeout(timer);

    }, [filters.search]);


    // ===============================
    // FETCH PAYMENTS AND STATISTICS
    // ===============================

    useEffect(() => {

        let active = true;

        let refreshTimer;

        async function loadPayments(
            background = false
        ) {

            if (background) {

                setRefreshing(true);

            } else {

                setLoading(true);

            }

            setError("");

            setStatsError("");

            try {

                const results =
                    await Promise.allSettled([

                        getAdminPayments({

                            page,

                            limit: PAGE_SIZE,

                            status: filters.status,

                            paymentMethod:
                                filters.paymentMethod,

                            search: debouncedSearch,

                        }),

                        getRevenueStats(),

                    ]);

                if (!active) {

                    return;

                }

                const [
                    paymentResult,
                    statsResult,
                ] = results;


                // Payment records

                if (
                    paymentResult.status === "fulfilled"
                ) {

                    const result = paymentResult.value;

                    setPayments(result.payments);

                    setPagination(result.pagination);

                    setLastUpdated(
                        new Date().toISOString()
                    );

                    const maximumPage = Math.max(
                        1,
                        result.pagination.totalPages
                    );

                    if (page > maximumPage) {

                        setPage(maximumPage);

                    }

                } else {

                    setError(

                        paymentResult.reason
                            ?.response?.data?.message ||

                        paymentResult.reason?.message ||

                        "Unable to load payments."

                    );

                }


                // Revenue statistics

                if (
                    statsResult.status === "fulfilled"
                ) {

                    setStats(statsResult.value);

                } else {

                    setStatsError(

                        statsResult.reason
                            ?.response?.data?.message ||

                        "Unable to load revenue statistics."

                    );

                }

            } catch (requestError) {

                if (active) {

                    setError(

                        requestError?.response?.data?.message ||

                        requestError.message ||

                        "Something went wrong."

                    );

                }

            } finally {

                if (active) {

                    setLoading(false);

                    setRefreshing(false);

                    refreshTimer = setTimeout(
                        () => loadPayments(true),
                        REFRESH_INTERVAL
                    );

                }

            }

        }

        loadPayments();

        return () => {

            active = false;

            clearTimeout(refreshTimer);

        };

    }, [

        page,

        filters.status,

        filters.paymentMethod,

        debouncedSearch,

        refreshCount,

    ]);


    // ===============================
    // FILTER HANDLERS
    // ===============================

    function handleFilterChange(nextFilters) {

        setFilters(nextFilters);

        setPage(1);

    }


    function handleResetFilters() {

        setFilters({ ...INITIAL_FILTERS });

        setDebouncedSearch("");

        setPage(1);

    }


    // ===============================
    // REFRESH HANDLER
    // ===============================

    function handleRefresh() {

        setRefreshCount(
            (previous) => previous + 1
        );

    }


    // ===============================
    // PAGINATION HANDLER
    // ===============================

    function handlePageChange(nextPage) {

        setPage(nextPage);

    }


    // ===============================
    // PAYMENT DETAILS HANDLERS
    // ===============================

    function handleViewDetails(payment) {

        setSelectedPayment(payment);

    }


    function handleCloseDetails() {

        setSelectedPayment(null);

    }


    // ===============================
    // REVENUE STATISTICS
    // ===============================

    const statCards = [

        {
            title: "Total Revenue",

            value: stats
                ? formatCurrency(stats.total_revenue)
                : "—",

            icon: Wallet,

            color: "green",

            description: "Net collected revenue",
        },

        {
            title: "Pending Amount",

            value: stats
                ? formatCurrency(stats.pending_amount)
                : "—",

            icon: Clock,

            color: "yellow",

            description: "Awaiting payment collection",
        },

        {
            title: "Paid Payments",

            value: stats?.paid_payments ?? "—",

            icon: CheckCircle,

            color: "green",

            description: "Successfully paid payments",
        },

        {
            title: "Failed Payments",

            value: stats?.failed_payments ?? "—",

            icon: XCircle,

            color: "red",

            description: "Failed or cancelled payments",
        },

        {
            title: "Pending Payments",

            value: stats?.pending_payments ?? "—",

            icon: Hourglass,

            color: "orange",

            description: "Payments awaiting confirmation",
        },

        {
            title: "Total Refunds",

            value: stats
                ? formatCurrency(stats.total_refunds)
                : "—",

            icon: RotateCcw,

            color: "blue",

            description: "Total refunded amount",
        },

    ];


    const firstRecord = pagination.total === 0
        ? 0
        : (pagination.page - 1) * pagination.limit + 1;

    const lastRecord = Math.min(

        pagination.page * pagination.limit,

        pagination.total

    );


    const searchPending =
        filters.search.trim() !== debouncedSearch;


    const controlsDisabled =
        loading || refreshing || searchPending;


    // ===============================
    // PAGE UI
    // ===============================

    return (

        <div className="space-y-6">

            {/* Page header */}

            <div className="flex flex-wrap items-start justify-between gap-4">

                <div>

                    <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">

                        Payment Management

                    </h1>

                    <p className="mt-2 text-sm text-gray-500">

                        Monitor customer payments, revenue,
                        and payment collection status.

                    </p>

                    {lastUpdated && (

                        <p className="mt-2 text-xs text-gray-400">

                            Last updated:{" "}
                            {formatDateTime(lastUpdated)}

                        </p>

                    )}

                </div>


                <button
                    type="button"
                    disabled={controlsDisabled}
                    onClick={handleRefresh}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 shadow-sm transition hover:border-orange-300 hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                >

                    <RefreshCw
                        size={17}
                        className={
                            loading || refreshing
                                ? "animate-spin"
                                : ""
                        }
                    />

                    {refreshing
                        ? "Refreshing..."
                        : "Refresh"}

                </button>

            </div>


            {/* Revenue statistics */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

                {statCards.map((stat) => (

                    <StatCard
                        key={stat.title}
                        title={stat.title}
                        value={stat.value}
                        icon={stat.icon}
                        description={stat.description}
                        color={stat.color}
                        loading={loading && !stats}
                    />

                ))}

            </div>


            {/* Statistics error */}

            {statsError && (

                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-yellow-200 bg-yellow-50 p-4"
                >

                    <AlertCircle
                        size={20}
                        className="shrink-0 text-yellow-600"
                    />

                    <div>

                        <p className="font-semibold text-yellow-800">

                            Revenue statistics unavailable

                        </p>

                        <p className="mt-1 text-sm text-yellow-700">

                            {statsError}

                        </p>

                        {stats && (

                            <p className="mt-1 text-xs text-yellow-700">

                                Showing previously loaded statistics.

                            </p>

                        )}

                    </div>

                </div>

            )}


            {/* Payment filters */}

            <PaymentFilters
                filters={filters}
                onChange={handleFilterChange}
                onReset={handleResetFilters}
            />


            {/* Payment records header */}

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="flex items-center gap-3">

                    <div className="rounded-xl bg-orange-50 p-3">

                        <Receipt
                            size={22}
                            className="text-orange-500"
                        />

                    </div>

                    <div>

                        <h2 className="text-lg font-semibold text-gray-900">

                            Payment Records

                        </h2>

                        <p className="text-sm text-gray-500">

                            {pagination.total} matching payments

                        </p>

                    </div>

                </div>


                <div className="flex items-center gap-2 text-xs text-gray-500">

                    <span className="h-2 w-2 rounded-full bg-green-500" />

                    Auto-refresh every 15 seconds

                </div>

            </div>


            {/* Payment listing error */}

            {error && (

                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4"
                >

                    <div className="flex items-start gap-3">

                        <AlertCircle
                            size={20}
                            className="shrink-0 text-red-600"
                        />

                        <div>

                            <p className="font-semibold text-red-700">

                                Failed to load payments

                            </p>

                            <p className="mt-1 text-sm text-red-600">

                                {error}

                            </p>

                        </div>

                    </div>


                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={controlsDisabled}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                    >

                        Try Again

                    </button>

                </div>

            )}


            {/* Payment records table */}

            <AdminPaymentTable
                payments={error ? [] : payments}
                loading={loading || searchPending}
                disabled={controlsDisabled || Boolean(error)}
                onViewDetails={handleViewDetails}
            />


            {/* Pagination */}

            {!loading && !error && !searchPending &&
                pagination.total > 0 && (

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4">

                    <p className="text-sm text-gray-500">

                        Showing{" "}

                        <span className="font-medium text-gray-900">
                            {firstRecord}
                        </span>

                        {" "}to{" "}

                        <span className="font-medium text-gray-900">
                            {lastRecord}
                        </span>

                        {" "}of{" "}

                        <span className="font-medium text-gray-900">
                            {pagination.total}
                        </span>

                        {" "}payments

                    </p>


                    <Pagination
                        page={pagination.page}
                        totalPages={pagination.totalPages}
                        onPageChange={handlePageChange}
                        disabled={controlsDisabled}
                    />

                </div>

            )}


            {/* Payment details modal */}

            {selectedPayment && (

                <PaymentDetailsModal
                    payment={selectedPayment}
                    onClose={handleCloseDetails}
                />

            )}

        </div>

    );

}