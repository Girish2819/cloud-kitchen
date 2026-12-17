import {
    useState,
    useEffect,
} from "react";

import {
    Wallet,
    ShoppingBag,
    Users,
    Utensils,
    Clock,
    CheckCircle2,
    XCircle,
    Layers,
    RefreshCw,
    AlertCircle,
    ChefHat,
    Truck,
    PackageCheck,
} from "lucide-react";

import {
    useAuth,
} from "../../hooks/useAuth.js";

import {
    getDashboardOverview,
    getDailySales,
} from "../../services/dashboard.service.js";

import StatCard from "../../components/admin/StatCard.jsx";
import RevenueChart from "../../components/admin/RevenueChart.jsx";
import OrderStatusChart from "../../components/admin/OrderStatusChart.jsx";
import RecentOrders from "../../components/admin/RecentOrders.jsx";
import PopularItems from "../../components/admin/PopularItems.jsx";

import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";

import formatCurrency from "../../utils/formatCurrency.js";

import {
    formatDateTime,
} from "../../utils/formatDate.js";

export default function Dashboard() {

    const { user } = useAuth();

    const [dashboard, setDashboard] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [refreshCount, setRefreshCount] =
        useState(0);

    const [salesDays, setSalesDays] =
        useState(7);

    const [dailySales, setDailySales] =
        useState([]);

    const [salesLoading, setSalesLoading] =
        useState(true);

    const [salesError, setSalesError] =
        useState("");

    // ==============================
    // Fetch complete dashboard
    // ==============================

    useEffect(() => {

        let active = true;

        const fetchDashboard = async () => {

            setLoading(true);
            setError("");

            try {

                const data =
                    await getDashboardOverview();

                if (!active) return;

                setDashboard(data);

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        "Unable to load dashboard."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        fetchDashboard();

        return () => {
            active = false;
        };

    }, [refreshCount]);

    // ==============================
    // Fetch selected revenue period
    // ==============================

    useEffect(() => {

        let active = true;

        const fetchSales = async () => {

            setSalesLoading(true);
            setSalesError("");

            try {

                const data =
                    await getDailySales(salesDays);

                if (!active) return;

                setDailySales(data);

            } catch (err) {

                if (active) {

                    setSalesError(
                        err.response?.data?.message ||
                        "Unable to load revenue data."
                    );

                }

            } finally {

                if (active) {
                    setSalesLoading(false);
                }

            }

        };

        fetchSales();

        return () => {
            active = false;
        };

    }, [salesDays, refreshCount]);

    // ==============================
    // Refresh dashboard
    // ==============================

    const handleRefresh = () => {

        setRefreshCount(
            (previous) => previous + 1
        );

    };

    // ==============================
    // Initial loading state
    // ==============================

    if (loading && !dashboard) {

        return (
            <div className="flex min-h-[60vh] items-center justify-center">

                <Loader message="Loading admin dashboard..." />

            </div>
        );

    }

    // ==============================
    // Initial error state
    // ==============================

    if (error && !dashboard) {

        return (
            <div className="rounded-2xl border border-red-100 bg-white p-10 text-center">

                <AlertCircle
                    size={45}
                    className="mx-auto mb-4 text-red-500"
                />

                <h2 className="text-xl font-bold text-gray-900">
                    Unable to Load Dashboard
                </h2>

                <p className="mt-3 text-sm text-gray-500">
                    {error}
                </p>

                <Button
                    onClick={handleRefresh}
                    className="mt-6"
                >
                    Try Again
                </Button>

            </div>
        );

    }

    const orders =
        dashboard?.orders || {};

    const revenue =
        dashboard?.revenue || {};

    const customers =
        dashboard?.customers || {};

    const menu =
        dashboard?.menu || {};

    const categories =
        dashboard?.categories || {};

    const recentOrders =
        dashboard?.recent_orders || [];

    const popularItems =
        dashboard?.popular_items || [];

    const activeOrders =
        Number(orders.pending_orders || 0) +
        Number(orders.confirmed_orders || 0) +
        Number(orders.preparing_orders || 0) +
        Number(orders.ready_orders || 0) +
        Number(orders.out_for_delivery_orders || 0);

    return (
        <section className="space-y-8">

            {/* Welcome header */}

            <div className="flex flex-wrap items-start justify-between gap-4">

                <div>

                    <h1 className="text-3xl font-extrabold text-gray-900">

                        Dashboard Overview

                    </h1>

                    <p className="mt-2 text-sm text-gray-500">

                        Welcome back, {user?.name || "Admin"}.
                        Monitor your kitchen performance.

                    </p>

                    {dashboard?.generated_at && (

                        <p className="mt-2 text-xs text-gray-400">

                            Last updated:{" "}
                            {formatDateTime(
                                dashboard.generated_at
                            )}

                        </p>

                    )}

                </div>

                <Button
                    variant="outline"
                    onClick={handleRefresh}
                    disabled={loading || salesLoading}
                >

                    <RefreshCw
                        size={18}
                        className={
                            loading || salesLoading
                                ? "animate-spin"
                                : ""
                        }
                    />

                    Refresh Dashboard

                </Button>

            </div>

            {/* Refresh error */}

            {error && (

                <div
                    role="alert"
                    className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
                >

                    <AlertCircle
                        size={20}
                        className="shrink-0"
                    />

                    {error} Showing last available data.

                </div>

            )}

            {/* Primary statistics */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <StatCard
                    title="Total Revenue"
                    value={formatCurrency(
                        revenue.total_revenue
                    )}
                    icon={Wallet}
                    color="green"
                    description="Net collections after refunds"
                />

                <StatCard
                    title="Total Orders"
                    value={orders.total_orders ?? 0}
                    icon={ShoppingBag}
                    color="orange"
                    description={`${activeOrders} active orders`}
                />

                <StatCard
                    title="Total Customers"
                    value={customers.total_customers ?? 0}
                    icon={Users}
                    color="blue"
                    description={`${customers.active_customers ?? 0} active customers`}
                />

                <StatCard
                    title="Menu Items"
                    value={menu.total_menu_items ?? 0}
                    icon={Utensils}
                    color="purple"
                    description={`${menu.available_items ?? 0} available items`}
                />

            </div>

            {/* Secondary statistics */}

            <div>

                <h2 className="mb-4 text-xl font-bold text-gray-900">

                    Kitchen Overview

                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <StatCard
                        title="Pending Orders"
                        value={orders.pending_orders ?? 0}
                        icon={Clock}
                        color="yellow"
                        description="Waiting for confirmation"
                    />

                    <StatCard
                        title="Preparing Orders"
                        value={orders.preparing_orders ?? 0}
                        icon={ChefHat}
                        color="orange"
                        description="Currently being prepared"
                    />

                    <StatCard
                        title="Ready Orders"
                        value={orders.ready_orders ?? 0}
                        icon={PackageCheck}
                        color="purple"
                        description="Ready for dispatch"
                    />

                    <StatCard
                        title="Out for Delivery"
                        value={orders.out_for_delivery_orders ?? 0}
                        icon={Truck}
                        color="blue"
                        description="On the way to customers"
                    />

                    <StatCard
                        title="Delivered Orders"
                        value={orders.delivered_orders ?? 0}
                        icon={CheckCircle2}
                        color="green"
                        description="Successfully delivered"
                    />

                    <StatCard
                        title="Cancelled Orders"
                        value={orders.cancelled_orders ?? 0}
                        icon={XCircle}
                        color="red"
                        description="Cancelled customer orders"
                    />

                    <StatCard
                        title="Pending Payments"
                        value={formatCurrency(
                            revenue.pending_amount
                        )}
                        icon={Wallet}
                        color="yellow"
                        description={`${revenue.pending_payments ?? 0} pending payments`}
                    />

                    <StatCard
                        title="Categories"
                        value={categories.total_categories ?? 0}
                        icon={Layers}
                        color="purple"
                        description={`${categories.active_categories ?? 0} active categories`}
                    />

                </div>

            </div>

            {/* Analytics charts */}

            <div className="grid items-start gap-6 xl:grid-cols-3">

                <div className="min-w-0 xl:col-span-2">

                    <RevenueChart
                        data={dailySales}
                        days={salesDays}
                        onDaysChange={setSalesDays}
                        loading={salesLoading}
                        error={salesError}
                    />

                </div>

                <OrderStatusChart
                    stats={orders}
                />

            </div>

            {/* Popular items and payment overview */}

            <div className="grid items-start gap-6 lg:grid-cols-2">

                <PopularItems
                    items={popularItems}
                />

                <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">

                    <div className="mb-6 flex items-center gap-2">

                        <Wallet
                            size={23}
                            className="text-primary"
                        />

                        <h2 className="text-lg font-bold text-gray-900">

                            Payment Overview

                        </h2>

                    </div>

                    <div className="space-y-4">

                        <div className="flex items-center justify-between rounded-xl bg-green-50 p-4">

                            <span className="text-sm font-medium text-green-700">

                                Successful Payments

                            </span>

                            <span className="text-lg font-bold text-green-700">

                                {revenue.paid_payments ?? 0}

                            </span>

                        </div>

                        <div className="flex items-center justify-between rounded-xl bg-yellow-50 p-4">

                            <span className="text-sm font-medium text-yellow-700">

                                Pending Payments

                            </span>

                            <span className="text-lg font-bold text-yellow-700">

                                {revenue.pending_payments ?? 0}

                            </span>

                        </div>

                        <div className="flex items-center justify-between rounded-xl bg-red-50 p-4">

                            <span className="text-sm font-medium text-red-700">

                                Failed Payments

                            </span>

                            <span className="text-lg font-bold text-red-700">

                                {revenue.failed_payments ?? 0}

                            </span>

                        </div>

                        <div className="flex items-center justify-between rounded-xl bg-gray-50 p-4">

                            <span className="text-sm font-medium text-gray-700">

                                Total Refunds

                            </span>

                            <span className="text-lg font-bold text-gray-900">

                                {formatCurrency(
                                    revenue.total_refunds
                                )}

                            </span>

                        </div>

                    </div>

                </section>

            </div>

            {/* Recent orders */}

            <RecentOrders
                orders={recentOrders}
            />

        </section>
    );
}