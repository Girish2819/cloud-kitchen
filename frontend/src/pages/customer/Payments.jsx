import {
    useState,
    useEffect,
} from "react";

import {
    Wallet,
    Receipt,
    Clock,
    XCircle,
    Search,
    RefreshCw,
    AlertCircle,
    CheckCircle2,
} from "lucide-react";

import PaymentCard
    from "../../components/customer/PaymentCard.jsx";

import Loader
    from "../../components/common/Loader.jsx";

import EmptyState
    from "../../components/common/EmptyState.jsx";

import Button
    from "../../components/common/Button.jsx";

import {
    getCustomerPayments,
} from "../../services/payment.service.js";

import {
    PAYMENT_STATUS_CONFIG,
    PAYMENT_METHOD_LABELS,
} from "../../utils/constants.js";

import formatCurrency
    from "../../utils/formatCurrency.js";

const PAYMENT_FILTERS = [
    {
        value: "",
        label: "All Payments",
    },
    ...Object.entries(PAYMENT_STATUS_CONFIG).map(
        ([value, config]) => ({
            value,
            label: config.label,
        })
    ),
];

// Convert PostgreSQL decimal strings into paise.

function toPaise(value) {
    const amount = String(value ?? "0");

    if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
        return 0n;
    }

    const [whole, fraction = ""] = amount.split(".");

    return (
        BigInt(whole) * 100n +
        BigInt(fraction.padEnd(2, "0"))
    );
}

function formatPaise(value) {
    return formatCurrency(Number(value) / 100);
}

// Calculate payment statistics.

function calculateStats(payments) {

    let totalPaid = 0n;
    let pendingAmount = 0n;
    let failedPayments = 0;
    let paidPayments = 0;

    for (const payment of payments) {

        const amount = toPaise(payment.amount);

        const refunded = toPaise(
            payment.refunded_amount
        );

        if (
            [
                "paid",
                "partially_refunded",
                "refunded",
            ].includes(payment.payment_status)
        ) {
            totalPaid += amount - refunded;
        }

        if (
            ["pending", "processing"].includes(
                payment.payment_status
            )
        ) {
            pendingAmount += amount;
        }

        if (payment.payment_status === "failed") {
            failedPayments += 1;
        }

        if (payment.payment_status === "paid") {
            paidPayments += 1;
        }
    }

    return {
        totalPaid,
        pendingAmount,
        failedPayments,
        paidPayments,
        totalPayments: payments.length,
    };
}

// Reusable payment statistics card.

function PaymentStatCard({
    title,
    value,
    icon: Icon,
    color,
    background,
}) {
    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

            <div
                className={`mb-4 inline-flex rounded-xl p-3 ${background} ${color}`}
            >
                <Icon size={24} />
            </div>

            <p className="text-sm font-medium text-gray-500">
                {title}
            </p>

            <p className={`mt-2 text-2xl font-extrabold ${color}`}>
                {value}
            </p>

        </div>
    );
}

export default function Payments() {

    const [payments, setPayments] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [search, setSearch] = useState("");

    const [statusFilter, setStatusFilter] =
        useState("");

    const [refreshCount, setRefreshCount] =
        useState(0);

    // Fetch payment history.

    useEffect(() => {

        let active = true;

        const fetchPayments = async () => {

            setLoading(true);
            setError("");

            try {

                const data =
                    await getCustomerPayments();

                if (!active) return;

                if (!Array.isArray(data)) {
                    throw new Error(
                        "Invalid payment response."
                    );
                }

                setPayments(data);

            } catch (err) {

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to fetch payment history."
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }
        };

        fetchPayments();

        return () => {
            active = false;
        };

    }, [refreshCount]);

    // Refresh payment history.

    const handleRefresh = () => {
        setRefreshCount(
            (previous) => previous + 1
        );
    };

    // Reset search and filters.

    const handleResetFilters = () => {
        setSearch("");
        setStatusFilter("");
    };

    const stats = calculateStats(payments);

    const normalizedSearch =
        search.trim().toLowerCase();

    // Apply search and status filters.

    const filteredPayments = payments.filter(
        (payment) => {

            const matchesStatus =
                !statusFilter ||
                payment.payment_status === statusFilter;

            const searchableText = [
                payment.id,
                payment.order_id,
                payment.order_number,
                payment.transaction_id,
                payment.payment_method,
                PAYMENT_METHOD_LABELS[
                    payment.payment_method
                ],
                payment.payment_status,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const matchesSearch =
                !normalizedSearch ||
                searchableText.includes(
                    normalizedSearch
                );

            return matchesStatus && matchesSearch;
        }
    );

    return (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

            {/* Page header */}

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

                <div>

                    <div className="flex items-center gap-3">

                        <div className="rounded-xl bg-primary-light p-3 text-primary">
                            <Wallet size={28} />
                        </div>

                        <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
                            Payment History
                        </h1>

                    </div>

                    <p className="mt-3 text-gray-500">
                        View your payments and transaction records.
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

                    Refresh Payments

                </Button>

            </div>

            {loading ? (

                <Loader message="Loading payment history..." />

            ) : error ? (

                <EmptyState
                    icon={AlertCircle}
                    title="Unable to load payments"
                    description={error}
                    actionLabel="Try Again"
                    onAction={handleRefresh}
                />

            ) : (

                <>

                    {/* Payment statistics */}

                    <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

                        <PaymentStatCard
                            title="Total Paid (Net)"
                            value={formatPaise(stats.totalPaid)}
                            icon={CheckCircle2}
                            color="text-green-600"
                            background="bg-green-100"
                        />

                        <PaymentStatCard
                            title="Total Payments"
                            value={stats.totalPayments}
                            icon={Receipt}
                            color="text-primary"
                            background="bg-primary-light"
                        />

                        <PaymentStatCard
                            title="Pending Amount"
                            value={formatPaise(stats.pendingAmount)}
                            icon={Clock}
                            color="text-yellow-600"
                            background="bg-yellow-100"
                        />

                        <PaymentStatCard
                            title="Failed / Cancelled"
                            value={stats.failedPayments}
                            icon={XCircle}
                            color="text-red-600"
                            background="bg-red-100"
                        />

                    </div>

                    {/* Search and filters */}

                    <div className="mb-6 space-y-5 rounded-2xl border border-gray-200 bg-white p-5">

                        <div className="relative">

                            <Search
                                size={20}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                            />

                            <input
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(
                                        event.target.value
                                    )
                                }
                                placeholder="Search by order number, payment ID or method..."
                                aria-label="Search payments"
                                className="w-full rounded-xl border border-gray-200 py-3 pl-12 pr-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-orange-100"
                            />

                        </div>

                        <div className="flex flex-wrap gap-2">

                            {PAYMENT_FILTERS.map(
                                (filter) => (

                                    <button
                                        key={filter.value}
                                        type="button"
                                        aria-pressed={
                                            statusFilter === filter.value
                                        }
                                        onClick={() =>
                                            setStatusFilter(
                                                filter.value
                                            )
                                        }
                                        className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                                            statusFilter === filter.value
                                                ? "bg-primary text-white"
                                                : "bg-gray-100 text-gray-600 hover:bg-orange-50 hover:text-primary"
                                        }`}
                                    >

                                        {filter.label}

                                    </button>

                                )
                            )}

                        </div>

                        {(search || statusFilter) && (

                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="text-sm font-semibold text-primary hover:underline"
                            >
                                Clear Filters
                            </button>

                        )}

                    </div>

                    {/* Payment records */}

                    {filteredPayments.length === 0 ? (

                        <EmptyState
                            icon={Wallet}
                            title="No payments found"
                            description={
                                payments.length === 0
                                    ? "Your payment records will appear here after placing an order."
                                    : "No payments match your current search or filters."
                            }
                            actionLabel={
                                payments.length > 0
                                    ? "Clear Filters"
                                    : undefined
                            }
                            onAction={handleResetFilters}
                        />

                    ) : (

                        <>

                            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                                <p className="text-sm text-gray-500">

                                    Showing {filteredPayments.length} of{" "}
                                    {payments.length} payments

                                </p>

                                <p className="text-sm font-medium text-green-600">

                                    {stats.paidPayments} fully paid

                                </p>

                            </div>

                            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

                                {filteredPayments.map(
                                    (payment) => (

                                        <PaymentCard
                                            key={payment.id}
                                            payment={payment}
                                        />

                                    )
                                )}

                            </div>

                        </>

                    )}

                </>

            )}

        </section>
    );
}