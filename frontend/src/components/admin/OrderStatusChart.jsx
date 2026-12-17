import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

import {
    ChartPie,
    ShoppingBag,
} from "lucide-react";

import Loader from "../common/Loader.jsx";

const STATUS_ITEMS = [
    {
        key: "pending_orders",
        name: "Pending",
        color: "#eab308",
    },
    {
        key: "confirmed_orders",
        name: "Confirmed",
        color: "#3b82f6",
    },
    {
        key: "preparing_orders",
        name: "Preparing",
        color: "#f97316",
    },
    {
        key: "ready_orders",
        name: "Ready",
        color: "#a855f7",
    },
    {
        key: "out_for_delivery_orders",
        name: "Out for Delivery",
        color: "#6366f1",
    },
    {
        key: "delivered_orders",
        name: "Delivered",
        color: "#22c55e",
    },
    {
        key: "cancelled_orders",
        name: "Cancelled",
        color: "#ef4444",
    },
];

function OrderTooltip({
    active,
    payload,
}) {

    if (!active || !payload?.length) {
        return null;
    }

    const item = payload[0].payload;

    return (
        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-lg">

            <div className="flex items-center gap-2">

                <span
                    className="h-3 w-3 rounded-full"
                    style={{
                        backgroundColor: item.color,
                    }}
                />

                <p className="text-sm font-semibold text-gray-800">
                    {item.name}
                </p>

            </div>

            <p className="mt-2 text-sm text-gray-600">
                Orders: {item.value}
            </p>

        </div>
    );
}

export default function OrderStatusChart({
    stats = {},
    loading = false,
}) {

    const chartData = STATUS_ITEMS.map(
        (item) => ({
            ...item,
            value: Number(stats[item.key] || 0),
        })
    );

    const visibleData = chartData.filter(
        (item) => item.value > 0
    );

    const totalOrders = Number(
        stats.total_orders ?? chartData.reduce(
            (total, item) => total + item.value,
            0
        )
    );

    const deliveredOrders = Number(
        stats.delivered_orders || 0
    );

    const cancelledOrders = Number(
        stats.cancelled_orders || 0
    );

    const deliveredPercentage =
        totalOrders > 0
            ? (
                deliveredOrders /
                totalOrders * 100
            ).toFixed(1)
            : "0.0";

    const cancelledPercentage =
        totalOrders > 0
            ? (
                cancelledOrders /
                totalOrders * 100
            ).toFixed(1)
            : "0.0";

    return (
        <section className="min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">

            {/* Header */}

            <div className="mb-5">

                <div className="flex items-center gap-2">

                    <ChartPie
                        size={23}
                        className="text-primary"
                    />

                    <h2 className="text-lg font-bold text-gray-900">
                        Order Distribution
                    </h2>

                </div>

                <p className="mt-2 text-sm text-gray-500">
                    Breakdown of orders by current status
                </p>

            </div>

            {loading ? (

                <div className="flex h-80 items-center justify-center">

                    <Loader message="Loading order statistics..." />

                </div>

            ) : totalOrders === 0 ? (

                <div className="flex h-80 flex-col items-center justify-center gap-3 text-gray-400">

                    <ShoppingBag size={44} />

                    <p className="text-sm">
                        No orders available yet.
                    </p>

                </div>

            ) : (

                <>

                    {/* Doughnut chart */}

                    <div className="relative h-64 w-full min-w-0">

                        <ResponsiveContainer
                            width="100%"
                            height="100%"
                        >

                            <PieChart>

                                <Pie
                                    data={visibleData}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    innerRadius="62%"
                                    outerRadius="88%"
                                    paddingAngle={
                                        visibleData.length > 1
                                            ? 3
                                            : 0
                                    }
                                    stroke="none"
                                >

                                    {visibleData.map(
                                        (item) => (

                                            <Cell
                                                key={item.key}
                                                fill={item.color}
                                            />

                                        )
                                    )}

                                </Pie>

                                <Tooltip
                                    content={<OrderTooltip />}
                                />

                            </PieChart>

                        </ResponsiveContainer>

                        {/* Center label */}

                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

                            <p className="text-3xl font-extrabold text-gray-900">

                                {totalOrders}

                            </p>

                            <p className="mt-1 text-xs text-gray-500">

                                Total Orders

                            </p>

                        </div>

                    </div>

                    {/* Custom legend */}

                    <div className="mt-4 space-y-3">

                        {chartData.map((item) => (

                            <div
                                key={item.key}
                                className="flex items-center justify-between gap-3"
                            >

                                <div className="flex items-center gap-2">

                                    <span
                                        className="h-3 w-3 shrink-0 rounded-full"
                                        style={{
                                            backgroundColor:
                                                item.color,
                                        }}
                                    />

                                    <span className="text-sm text-gray-600">

                                        {item.name}

                                    </span>

                                </div>

                                <span className="text-sm font-bold text-gray-900">

                                    {item.value}

                                </span>

                            </div>

                        ))}

                    </div>

                    {/* Order percentages */}

                    <div className="mt-6 grid grid-cols-2 gap-3 border-t border-gray-100 pt-5">

                        <div className="rounded-xl bg-green-50 p-4">

                            <p className="text-xs font-medium text-green-700">

                                Delivered

                            </p>

                            <p className="mt-1 text-xl font-extrabold text-green-600">

                                {deliveredPercentage}%

                            </p>

                        </div>

                        <div className="rounded-xl bg-red-50 p-4">

                            <p className="text-xs font-medium text-red-700">

                                Cancelled

                            </p>

                            <p className="mt-1 text-xl font-extrabold text-red-600">

                                {cancelledPercentage}%

                            </p>

                        </div>

                    </div>

                </>

            )}

        </section>
    );
}