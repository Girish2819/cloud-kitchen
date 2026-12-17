import { Link } from "react-router-dom";

import {
    Flame,
    Utensils,
    ArrowRight,
} from "lucide-react";

import Loader from "../common/Loader.jsx";

import formatCurrency from "../../utils/formatCurrency.js";

export default function PopularItems({
    items = [],
    loading = false,
}) {

    const maxQuantity = Math.max(
        1,
        ...items.map((item) =>
            Number(item.total_quantity_sold || 0)
        )
    );

    return (
        <section className="min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">

            <div className="mb-6">

                <div className="flex items-center gap-2">

                    <Flame
                        size={23}
                        className="text-primary"
                    />

                    <h2 className="text-lg font-bold text-gray-900">
                        Popular Food Items
                    </h2>

                </div>

                <p className="mt-2 text-sm text-gray-500">
                    Best-selling items from delivered orders
                </p>

            </div>

            {loading ? (

                <Loader message="Loading popular items..." />

            ) : items.length === 0 ? (

                <div className="flex flex-col items-center justify-center gap-3 py-12 text-gray-400">

                    <Utensils size={42} />

                    <p className="text-sm">
                        No completed sales yet.
                    </p>

                </div>

            ) : (

                <div className="space-y-6">

                    {items.map((item, index) => {

                        const quantity = Number(
                            item.total_quantity_sold || 0
                        );

                        const percentage =
                            quantity / maxQuantity * 100;

                        return (
                            <div
                                key={`${item.menu_item_id}-${item.item_name}`}
                            >

                                <div className="mb-3 flex items-center gap-3">

                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light font-bold text-primary">

                                        {index + 1}

                                    </div>

                                    <div className="min-w-0 flex-1">

                                        <p className="break-words text-sm font-bold text-gray-900">

                                            {item.item_name}

                                        </p>

                                        <p className="mt-1 text-xs text-gray-500">

                                            {quantity} units sold · {item.total_orders} orders

                                        </p>

                                    </div>

                                    <p className="shrink-0 text-sm font-bold text-gray-900">

                                        {formatCurrency(item.item_sales)}

                                    </p>

                                </div>

                                <div className="h-2 overflow-hidden rounded-full bg-gray-100">

                                    <div
                                        className="h-full rounded-full bg-orange-500 transition-all duration-500"
                                        style={{
                                            width: `${percentage}%`,
                                        }}
                                    />

                                </div>

                            </div>
                        );
                    })}

                </div>

            )}

            <div className="mt-6 border-t border-gray-100 pt-5">

                <Link
                    to="/admin/menu-items"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
                >

                    Manage Menu Items

                    <ArrowRight size={17} />

                </Link>

            </div>

        </section>
    );
}