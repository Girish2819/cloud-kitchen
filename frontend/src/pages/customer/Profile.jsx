import {
    useState,
    useEffect,
} from "react";

import {
    Link,
    useNavigate,
} from "react-router-dom";

import {
    User,
    Mail,
    Phone,
    CalendarDays,
    ShieldCheck,
    ShoppingBag,
    MapPin,
    Wallet,
    CheckCircle2,
    XCircle,
    ArrowRight,
    LogOut,
    RefreshCw,
    AlertCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import {
    useAuth,
} from "../../hooks/useAuth.js";

import {
    getCustomerOrders,
} from "../../services/order.service.js";

import {
    getAddresses,
} from "../../services/address.service.js";

import {
    getCustomerPayments,
} from "../../services/payment.service.js";

import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";

import formatCurrency
    from "../../utils/formatCurrency.js";

import {
    formatDate,
} from "../../utils/formatDate.js";

const INITIAL_STATS = {
    totalOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
    savedAddresses: 0,
    totalPaid: 0,
};

const ACCOUNT_LINKS = [
    {
        title: "My Orders",
        description: "View and track your food orders",
        icon: ShoppingBag,
        path: "/orders",
    },
    {
        title: "Saved Addresses",
        description: "Manage your delivery addresses",
        icon: MapPin,
        path: "/addresses",
    },
    {
        title: "Payment History",
        description: "View your payment records",
        icon: Wallet,
        path: "/payments",
    },
    {
        title: "Explore Menu",
        description: "Discover your favourite food",
        icon: ShoppingBag,
        path: "/menu",
    },
];

function toPaise(value) {

    const amount = String(value ?? "0");

    if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
        return 0n;
    }

    const [whole, fraction = ""] =
        amount.split(".");

    return (
        BigInt(whole) * 100n +
        BigInt(fraction.padEnd(2, "0"))
    );
}

function calculateTotalPaid(payments) {

    let total = 0n;

    for (const payment of payments) {

        if (
            [
                "paid",
                "refunded",
                "partially_refunded",
            ].includes(payment.payment_status)
        ) {

            total +=
                toPaise(payment.amount) -
                toPaise(payment.refunded_amount);

        }
    }

    return Number(total) / 100;
}

function ProfileStatCard({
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

function ProfileInfo({
    label,
    value,
    icon: Icon,
}) {

    return (
        <div className="flex items-start gap-4 rounded-xl bg-gray-50 p-4">

            <div className="rounded-lg bg-white p-2.5 text-primary">

                <Icon size={20} />

            </div>

            <div className="min-w-0">

                <p className="text-xs font-medium text-gray-500">
                    {label}
                </p>

                <p className="mt-1 break-words text-sm font-semibold text-gray-900">
                    {value || "Not provided"}
                </p>

            </div>

        </div>
    );
}

export default function Profile() {

    const { user, logout } = useAuth();

    const navigate = useNavigate();

    const [stats, setStats] =
        useState(INITIAL_STATS);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [refreshCount, setRefreshCount] =
        useState(0);

    const userId = user?.id;

    // Fetch customer account statistics.

    useEffect(() => {

        if (!userId) return;

        let active = true;

        const fetchProfileStats = async () => {

            setLoading(true);
            setError("");

            try {

                const [
                    allOrders,
                    deliveredOrders,
                    cancelledOrders,
                    addresses,
                    payments,
                ] = await Promise.all([

                    getCustomerOrders({
                        page: 1,
                        limit: 1,
                    }),

                    getCustomerOrders({
                        page: 1,
                        limit: 1,
                        status: "delivered",
                    }),

                    getCustomerOrders({
                        page: 1,
                        limit: 1,
                        status: "cancelled",
                    }),

                    getAddresses(),

                    getCustomerPayments(),

                ]);

                if (!active) return;

                setStats({

                    totalOrders: Number(
                        allOrders.pagination?.total || 0
                    ),

                    deliveredOrders: Number(
                        deliveredOrders.pagination?.total || 0
                    ),

                    cancelledOrders: Number(
                        cancelledOrders.pagination?.total || 0
                    ),

                    savedAddresses:
                        Array.isArray(addresses)
                            ? addresses.length
                            : 0,

                    totalPaid:
                        calculateTotalPaid(
                            Array.isArray(payments)
                                ? payments
                                : []
                        ),

                });

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        "Unable to load account statistics."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        fetchProfileStats();

        return () => {
            active = false;
        };

    }, [userId, refreshCount]);

    const handleRefresh = () => {

        setRefreshCount(
            (previous) => previous + 1
        );

    };

    const handleLogout = () => {

        logout();

        toast.success(
            "Logged out successfully."
        );

        navigate("/login", {
            replace: true,
        });

    };

    const initials =
        user?.name
            ?.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) =>
                part.charAt(0).toUpperCase()
            )
            .join("") || "U";

    if (!user) {

        return (
            <Loader message="Loading your profile..." />
        );

    }

    return (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

            {/* Page header */}

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

                <div>

                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
                        My Profile
                    </h1>

                    <p className="mt-2 text-gray-500">
                        View your account and activity.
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

                    Refresh Statistics

                </Button>

            </div>

            {/* Profile banner */}

            <div className="mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-orange-600 to-orange-400 p-6 text-white shadow-lg sm:p-8">

                <div className="flex flex-wrap items-center gap-6">

                    <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4 border-white/40 bg-white/20 text-3xl font-extrabold">

                        {initials}

                    </div>

                    <div className="min-w-0 flex-1">

                        <p className="text-sm text-orange-100">
                            Welcome back,
                        </p>

                        <h2 className="mt-1 break-words text-3xl font-extrabold">
                            {user.name}
                        </h2>

                        <p className="mt-2 break-all text-sm text-orange-100">
                            {user.email}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-2">

                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold">

                                <User size={14} />

                                Customer

                            </span>

                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold">

                                <ShieldCheck size={14} />

                                {user.is_active
                                    ? "Active Account"
                                    : "Inactive Account"}

                            </span>

                        </div>

                    </div>

                </div>

            </div>

            {/* Account statistics */}

            <h2 className="mb-5 text-xl font-bold text-gray-900">
                Account Overview
            </h2>

            {loading ? (

                <Loader message="Loading account statistics..." />

            ) : error ? (

                <div className="mb-8 rounded-xl border border-red-100 bg-red-50 p-5">

                    <div className="flex items-center gap-2 text-red-700">

                        <AlertCircle size={20} />

                        <p className="text-sm font-medium">
                            {error}
                        </p>

                    </div>

                    <button
                        type="button"
                        onClick={handleRefresh}
                        className="mt-3 text-sm font-bold text-red-700 underline"
                    >
                        Try Again
                    </button>

                </div>

            ) : (

                <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-5">

                    <ProfileStatCard
                        title="Total Orders"
                        value={stats.totalOrders}
                        icon={ShoppingBag}
                        color="text-primary"
                        background="bg-primary-light"
                    />

                    <ProfileStatCard
                        title="Delivered"
                        value={stats.deliveredOrders}
                        icon={CheckCircle2}
                        color="text-green-600"
                        background="bg-green-100"
                    />

                    <ProfileStatCard
                        title="Cancelled"
                        value={stats.cancelledOrders}
                        icon={XCircle}
                        color="text-red-600"
                        background="bg-red-100"
                    />

                    <ProfileStatCard
                        title="Saved Addresses"
                        value={stats.savedAddresses}
                        icon={MapPin}
                        color="text-blue-600"
                        background="bg-blue-100"
                    />

                    <ProfileStatCard
                        title="Total Paid (Net)"
                        value={formatCurrency(stats.totalPaid)}
                        icon={Wallet}
                        color="text-green-600"
                        background="bg-green-100"
                    />

                </div>

            )}

            <div className="grid items-start gap-6 lg:grid-cols-2">

                {/* Personal information */}

                <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">

                    <h2 className="mb-6 text-xl font-bold text-gray-900">
                        Personal Information
                    </h2>

                    <div className="space-y-4">

                        <ProfileInfo
                            label="Full Name"
                            value={user.name}
                            icon={User}
                        />

                        <ProfileInfo
                            label="Email Address"
                            value={user.email}
                            icon={Mail}
                        />

                        <ProfileInfo
                            label="Phone Number"
                            value={user.phone}
                            icon={Phone}
                        />

                        <ProfileInfo
                            label="Member Since"
                            value={formatDate(user.created_at)}
                            icon={CalendarDays}
                        />

                        <ProfileInfo
                            label="Account Role"
                            value="Customer"
                            icon={ShieldCheck}
                        />

                    </div>

                </section>

                {/* Account navigation */}

                <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">

                    <h2 className="mb-6 text-xl font-bold text-gray-900">
                        My Account
                    </h2>

                    <div className="space-y-3">

                        {ACCOUNT_LINKS.map((item) => {

                            const Icon = item.icon;

                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className="flex items-center gap-4 rounded-xl border border-gray-100 p-4 transition hover:border-orange-200 hover:bg-orange-50"
                                >

                                    <div className="shrink-0 rounded-xl bg-primary-light p-3 text-primary">

                                        <Icon size={22} />

                                    </div>

                                    <div className="min-w-0 flex-1">

                                        <p className="font-bold text-gray-900">
                                            {item.title}
                                        </p>

                                        <p className="mt-1 text-xs text-gray-500">
                                            {item.description}
                                        </p>

                                    </div>

                                    <ArrowRight
                                        size={18}
                                        className="shrink-0 text-gray-400"
                                    />

                                </Link>
                            );

                        })}

                    </div>

                    <div className="mt-6 border-t border-gray-100 pt-6">

                        <Button
                            variant="danger"
                            className="w-full"
                            onClick={handleLogout}
                        >

                            <LogOut size={18} />

                            Logout

                        </Button>

                    </div>

                </section>

            </div>

        </section>
    );
}