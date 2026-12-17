import {
    Search,
    Filter,
    RotateCcw,
} from "lucide-react";


const PAYMENT_STATUS_OPTIONS = [

    { value: "", label: "All Statuses" },

    { value: "pending", label: "Pending" },

    { value: "processing", label: "Processing" },

    { value: "paid", label: "Paid" },

    { value: "failed", label: "Failed" },

    { value: "refunded", label: "Refunded" },

    {
        value: "partially_refunded",
        label: "Partially Refunded",
    },

];


const PAYMENT_METHOD_OPTIONS = [

    { value: "", label: "All Methods" },

    { value: "cod", label: "Cash on Delivery" },

    { value: "upi", label: "UPI" },

    { value: "card", label: "Credit / Debit Card" },

    { value: "net_banking", label: "Net Banking" },

];


export default function PaymentFilters({

    filters,
    onChange,
    onReset,

}) {

    const hasActiveFilters = Boolean(

        filters.search ||
        filters.status ||
        filters.paymentMethod

    );


    function updateFilter(name, value) {

        onChange({

            ...filters,

            [name]: value,

        });

    }


    return (

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

            <div className="mb-4 flex items-center justify-between">

                <div className="flex items-center gap-2">

                    <Filter
                        size={18}
                        className="text-orange-500"
                    />

                    <h2 className="font-semibold text-gray-900">
                        Payment Filters
                    </h2>

                </div>


                {hasActiveFilters && (

                    <button
                        type="button"
                        onClick={onReset}
                        className="inline-flex items-center gap-2 text-sm font-medium text-orange-600 hover:text-orange-700"
                    >

                        <RotateCcw size={15} />

                        Reset Filters

                    </button>

                )}

            </div>


            <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">

                {/* Search */}

                <div className="lg:col-span-2">

                    <label
                        htmlFor="payment-search"
                        className="mb-2 block text-sm font-medium text-gray-700"
                    >
                        Search Payments
                    </label>

                    <div className="relative">

                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                            id="payment-search"
                            type="search"
                            maxLength={100}
                            value={filters.search || ""}
                            onChange={(event) =>
                                updateFilter(
                                    "search",
                                    event.target.value
                                )
                            }
                            placeholder="Payment ID, order number, customer..."
                            className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                        />

                    </div>

                </div>


                {/* Payment status */}

                <div>

                    <label
                        htmlFor="payment-status"
                        className="mb-2 block text-sm font-medium text-gray-700"
                    >
                        Payment Status
                    </label>

                    <select
                        id="payment-status"
                        value={filters.status || ""}
                        onChange={(event) =>
                            updateFilter(
                                "status",
                                event.target.value
                            )
                        }
                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                    >

                        {PAYMENT_STATUS_OPTIONS.map((option) => (

                            <option
                                key={option.value}
                                value={option.value}
                            >

                                {option.label}

                            </option>

                        ))}

                    </select>

                </div>


                {/* Payment method */}

                <div>

                    <label
                        htmlFor="payment-method"
                        className="mb-2 block text-sm font-medium text-gray-700"
                    >
                        Payment Method
                    </label>

                    <select
                        id="payment-method"
                        value={filters.paymentMethod || ""}
                        onChange={(event) =>
                            updateFilter(
                                "paymentMethod",
                                event.target.value
                            )
                        }
                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                    >

                        {PAYMENT_METHOD_OPTIONS.map((option) => (

                            <option
                                key={option.value}
                                value={option.value}
                            >

                                {option.label}

                            </option>

                        ))}

                    </select>

                </div>

            </div>

        </section>

    );

}