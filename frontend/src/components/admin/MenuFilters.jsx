import {
    Search,
    RotateCcw,
} from "lucide-react";

import Button from "../common/Button.jsx";

const SELECT_CLASS =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary";

export default function MenuFilters({
    filters,
    categories = [],
    onChange,
    onReset,
}) {

    return (
        <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

            {/* Search */}

            <div className="relative">

                <Search
                    size={20}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                    type="search"
                    value={filters.search}
                    onChange={(event) =>
                        onChange("search", event.target.value)
                    }
                    placeholder="Search food items..."
                    aria-label="Search food items"
                    maxLength={100}
                    className="w-full rounded-xl border border-gray-200 py-3 pl-12 pr-4 text-sm outline-none focus:border-primary"
                />

            </div>

            {/* Filters */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <div>

                    <label
                        htmlFor="filter-category"
                        className="mb-2 block text-xs font-semibold text-gray-600"
                    >
                        Category
                    </label>

                    <select
                        id="filter-category"
                        value={filters.categoryId}
                        onChange={(event) =>
                            onChange("categoryId", event.target.value)
                        }
                        className={SELECT_CLASS}
                    >

                        <option value="">
                            All Categories
                        </option>

                        {categories.map((category) => (

                            <option
                                key={category.id}
                                value={category.id}
                            >

                                {category.name}

                                {!category.is_active
                                    ? " (Inactive)"
                                    : ""}

                            </option>

                        ))}

                    </select>

                </div>

                <div>

                    <label
                        htmlFor="filter-food-type"
                        className="mb-2 block text-xs font-semibold text-gray-600"
                    >
                        Food Type
                    </label>

                    <select
                        id="filter-food-type"
                        value={filters.isVeg}
                        onChange={(event) =>
                            onChange("isVeg", event.target.value)
                        }
                        className={SELECT_CLASS}
                    >

                        <option value="">All Food Types</option>
                        <option value="true">Vegetarian</option>
                        <option value="false">Non-Vegetarian</option>

                    </select>

                </div>

                <div>

                    <label
                        htmlFor="filter-featured"
                        className="mb-2 block text-xs font-semibold text-gray-600"
                    >
                        Featured Status
                    </label>

                    <select
                        id="filter-featured"
                        value={filters.isFeatured}
                        onChange={(event) =>
                            onChange("isFeatured", event.target.value)
                        }
                        className={SELECT_CLASS}
                    >

                        <option value="">All Items</option>
                        <option value="true">Featured</option>
                        <option value="false">Not Featured</option>

                    </select>

                </div>

                <div>

                    <label
                        htmlFor="filter-sort"
                        className="mb-2 block text-xs font-semibold text-gray-600"
                    >
                        Sort By
                    </label>

                    <select
                        id="filter-sort"
                        value={filters.sort}
                        onChange={(event) =>
                            onChange("sort", event.target.value)
                        }
                        className={SELECT_CLASS}
                    >

                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                        <option value="price_asc">Price: Low to High</option>
                        <option value="price_desc">Price: High to Low</option>
                        <option value="name_asc">Name: A–Z</option>
                        <option value="name_desc">Name: Z–A</option>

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