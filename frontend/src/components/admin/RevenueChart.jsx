import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

import {
    TrendingUp,
    BarChart3,
} from "lucide-react";

import Loader from "../common/Loader.jsx";

import formatCurrency
    from "../../utils/formatCurrency.js";

const PERIOD_OPTIONS = [7, 14, 30];

function formatChartDate(value) {

    if (!value) return "—";

    const date = new Date(
        `${value}T00:00:00+05:30`
    );

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Kolkata",
    }).format(date);
}

function RevenueTooltip({
    active,
    payload,
}) {

    if (!active || !payload?.length) {
        return null;
    }

    const data = payload[0].payload;

    return (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-lg">

            <p className="mb-3 text-sm font-bold text-gray-900">
                {data.label}
            </p>

            <p className="text-xs text-gray-500">
                Gross Collections
            </p>

            <p className="mt-1 text-lg font-extrabold text-primary">
                {formatCurrency(data.revenue)}
            </p>

            <p className="mt-2 text-xs text-gray-600">
                Paid Orders: {data.paidOrders}
            </p>

        </div>
    );
}

export default function RevenueChart({
    data = [],
    days = 7,
    onDaysChange,
    loading = false,
    error = "",
}) {

    const chartData = data.map((item) => ({
        date: item.date,
        label: formatChartDate(item.date),
        revenue: Number(
            item.gross_collections || 0
        ),
        paidOrders: Number(
            item.paid_orders || 0
        ),
    }));

    const totalRevenuePaise =
        chartData.reduce(
            (total, item) =>
                total + Math.round(item.revenue * 100),
            0
        );

    const totalRevenue =
        totalRevenuePaise / 100;

    const totalPaidOrders =
        chartData.reduce(
            (total, item) =>
                total + item.paidOrders,
            0
        );

    return (
        <section className="min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">

            {/* Chart header */}

            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">

                <div>

                    <div className="flex items-center gap-2">

                        <TrendingUp
                            size={23}
                            className="text-primary"
                        />

                        <h2 className="text-lg font-bold text-gray-900">
                            Revenue Overview
                        </h2>

                    </div>

                    <p className="mt-2 text-sm text-gray-500">
                        Daily gross payment collections
                    </p>

                </div>

                <select
                    value={days}
                    onChange={(event) =>
                        onDaysChange?.(
                            Number(event.target.value)
                        )
                    }
                    disabled={loading || !onDaysChange}
                    aria-label="Revenue chart period"
                    className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 outline-none focus:border-primary"
                >

                    {PERIOD_OPTIONS.map((period) => (

                        <option
                            key={period}
                            value={period}
                        >
                            Last {period} days
                        </option>

                    ))}

                </select>

            </div>

            {loading ? (

                <div className="flex h-80 items-center justify-center">

                    <Loader message="Loading revenue data..." />

                </div>

            ) : error ? (

                <div
                    role="alert"
                    className="rounded-xl bg-red-50 p-5 text-sm text-red-700"
                >
                    {error}
                </div>

            ) : chartData.length === 0 ? (

                <div className="flex h-80 flex-col items-center justify-center gap-3 text-gray-400">

                    <BarChart3 size={44} />

                    <p className="text-sm">
                        No revenue data available.
                    </p>

                </div>

            ) : (

                <>

                    {/* Revenue summary */}

                    <div className="mb-6 flex flex-wrap items-end gap-6">

                        <div>

                            <p className="text-sm text-gray-500">
                                Gross Collections
                            </p>

                            <p className="mt-1 text-3xl font-extrabold text-gray-900">
                                {formatCurrency(totalRevenue)}
                            </p>

                        </div>

                        <div>

                            <p className="text-sm text-gray-500">
                                Paid Orders
                            </p>

                            <p className="mt-1 text-xl font-bold text-green-600">
                                {totalPaidOrders}
                            </p>

                        </div>

                    </div>

                    {/* Recharts bar chart */}

                    <div className="h-72 w-full min-w-0 sm:h-80">

                        <ResponsiveContainer
                            width="100%"
                            height="100%"
                        >

                            <BarChart
                                data={chartData}
                                margin={{
                                    top: 10,
                                    right: 10,
                                    left: 0,
                                    bottom: 5,
                                }}
                            >

                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#e5e7eb"
                                />

                                <XAxis
                                    dataKey="label"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{
                                        fontSize: 11,
                                        fill: "#6b7280",
                                    }}
                                    minTickGap={18}
                                />

                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    width={65}
                                    tick={{
                                        fontSize: 11,
                                        fill: "#6b7280",
                                    }}
                                    tickFormatter={(value) =>
                                        `₹${Number(value).toLocaleString("en-IN", {
                                            notation: "compact",
                                            maximumFractionDigits: 1,
                                        })}`
                                    }
                                />

                                <Tooltip
                                    content={<RevenueTooltip />}
                                    cursor={{
                                        fill: "#fff7ed",
                                    }}
                                />

                                <Bar
                                    dataKey="revenue"
                                    name="Gross Collections"
                                    fill="#f97316"
                                    radius={[6, 6, 0, 0]}
                                    maxBarSize={42}
                                />

                            </BarChart>

                        </ResponsiveContainer>

                    </div>

                </>

            )}

        </section>
    );
}