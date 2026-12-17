import {
    Search,
    RotateCcw,
    Filter,
} from "lucide-react";

import Button from "../common/Button.jsx";

import {
    ORDER_STATUS_FILTERS,
} from "../../utils/constants.js";

export default function OrderFilters({
    filters,
    onChange,
    onReset,
}) {
    return (
        <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

            <h2 className="flex items-center gap-2 font-bold text-gray-900">

                <Filter
                    size={18}
                    className="text-primary"
                />

                Search and Filters

            </h2>

            <div className="grid gap-4 lg:grid-cols-3">

                {/* Search */}

                <div className="lg:col-span-2">

                    <label
                        htmlFor="order-search"
                        className="mb-2 block text-sm font-semibold text-gray-700"
                    >
                        Search Orders
                    </label>

                    <div className="relative">

                        <Search
                            size={20}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                            id="order-search"
                            type="search"
                            value={filters.search}
                            onChange={(event) =>
                                onChange(
                                    "search",
                                    event.target.value
                                )
                            }
                            placeholder="Order number, customer name or email..."
                            maxLength={100}
                            className="w-full rounded-xl border border-gray-200 py-3 pl-12 pr-4 text-sm outline-none focus:border-primary"
                        />

                    </div>

                </div>

                {/* Status filter */}

                <div>

                    <label
                        htmlFor="order-status-filter"
                        className="mb-2 block text-sm font-semibold text-gray-700"
                    >
                        Order Status
                    </label>

                    <select
                        id="order-status-filter"
                        value={filters.status}
                        onChange={(event) =>
                            onChange(
                                "status",
                                event.target.value
                            )
                        }
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary"
                    >

                        {ORDER_STATUS_FILTERS.map(
                            (option) => (

                                <option
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </option>

                            )
                        )}

                    </select>

                </div>

            </div>

            <div className="flex justify-end">

                <Button
                    variant="outline"
                    onClick={onReset}
                >

                    <RotateCcw size={16} />

                    Reset Filters

                </Button>

            </div>

        </section>
    );
}