import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
    Search,
    SlidersHorizontal,
    UtensilsCrossed,
    AlertCircle,
    RefreshCw,
    X,
} from "lucide-react";

import FoodCard from "../../components/customer/FoodCard.jsx";
import Loader from "../../components/common/Loader.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";

import {
    getCategories,
} from "../../services/category.service.js";

import {
    getMenuItems,
} from "../../services/menu.service.js";

const PAGE_SIZE = 12;

const sortOptions = [
    { value: "newest", label: "Newest First" },
    { value: "oldest", label: "Oldest First" },
    { value: "price_asc", label: "Price: Low to High" },
    { value: "price_desc", label: "Price: High to Low" },
    { value: "name_asc", label: "Name: A to Z" },
    { value: "name_desc", label: "Name: Z to A" },
];

const selectClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-orange-100";

export default function Menu() {

    const [searchParams, setSearchParams] =
        useSearchParams();

    const [categories, setCategories] = useState([]);
    const [items, setItems] = useState([]);
    const [pagination, setPagination] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [categoryError, setCategoryError] = useState("");
    const [retryCount, setRetryCount] = useState(0);

    const [showFilters, setShowFilters] = useState(false);

    const search = searchParams.get("search") || "";
    const categoryId = searchParams.get("categoryId") || "";
    const isVeg = searchParams.get("isVeg") || "";
    const minPrice = searchParams.get("minPrice") || "";
    const maxPrice = searchParams.get("maxPrice") || "";
    const sort = searchParams.get("sort") || "newest";

    const rawPage = Number(searchParams.get("page") || 1);

    const page =
        Number.isInteger(rawPage) && rawPage > 0
            ? rawPage
            : 1;

    const invalidPrice =
        (minPrice !== "" &&
            (!Number.isFinite(Number(minPrice)) ||
                Number(minPrice) < 0)) ||
        (maxPrice !== "" &&
            (!Number.isFinite(Number(maxPrice)) ||
                Number(maxPrice) < 0)) ||
        (minPrice !== "" &&
            maxPrice !== "" &&
            Number(minPrice) > Number(maxPrice));

    // Update URL filters and reset pagination.

    const updateFilter = (key, value) => {

        setSearchParams((previous) => {

            const next = new URLSearchParams(previous);

            if (value === "" || value === null) {
                next.delete(key);
            } else {
                next.set(key, String(value));
            }

            if (key !== "page") {
                next.delete("page");
            }

            return next;

        }, {
            replace: key === "search" ||
                key === "minPrice" ||
                key === "maxPrice",
        });

    };

    const clearFilters = () => {
        setSearchParams({});
    };

    const hasFilters =
        Boolean(search) ||
        Boolean(categoryId) ||
        Boolean(isVeg) ||
        minPrice !== "" ||
        maxPrice !== "" ||
        sort !== "newest";

    // Fetch active categories.

    useEffect(() => {

        let active = true;

        const fetchCategories = async () => {

            try {

                const data = await getCategories();

                if (active) {

                    setCategories(
                        Array.isArray(data)
                            ? data
                            : data?.categories || []
                    );

                    setCategoryError("");

                }

            } catch {

                if (active) {
                    setCategoryError(
                        "Unable to load categories."
                    );
                }

            }

        };

        fetchCategories();

        return () => {
            active = false;
        };

    }, [retryCount]);

    // Fetch menu whenever URL filters change.

    useEffect(() => {

        let active = true;

        if (invalidPrice) {
            return;
        }

        const fetchMenu = async () => {

            if (!active) return;

            setLoading(true);
            setError("");

            try {

                const params = {
                    page,
                    limit: PAGE_SIZE,
                    sort,
                };

                if (search.trim()) {
                    params.search = search.trim();
                }

                if (categoryId) {
                    params.categoryId = categoryId;
                }

                if (isVeg !== "") {
                    params.isVeg = isVeg === "true";
                }

                if (minPrice !== "") {
                    params.minPrice = Number(minPrice);
                }

                if (maxPrice !== "") {
                    params.maxPrice = Number(maxPrice);
                }

                const result = await getMenuItems(params);

                if (active) {
                    setItems(result.items);
                    setPagination(result.pagination);
                }

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        "Unable to load food items."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        // Debounce requests while the user types.

        const timer = setTimeout(fetchMenu, 350);

        return () => {
            active = false;
            clearTimeout(timer);
        };

    }, [
        search,
        categoryId,
        isVeg,
        minPrice,
        maxPrice,
        sort,
        page,
        retryCount,
        invalidPrice,
    ]);

    return (
        <>

            {/* Page header */}

            <section className="border-b border-orange-100 bg-gradient-to-r from-orange-50 to-orange-100">

                <div className="mx-auto max-w-7xl px-6 py-14 lg:px-8">

                    <span className="text-sm font-bold uppercase tracking-wider text-primary">
                        Explore our kitchen
                    </span>

                    <h1 className="mt-3 text-4xl font-extrabold text-gray-900 sm:text-5xl">
                        Our Menu
                    </h1>

                    <p className="mt-4 max-w-xl text-gray-600">
                        Find your favourite dishes, explore
                        new flavours and enjoy freshly
                        prepared meals.
                    </p>

                </div>

            </section>

            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

                {/* Search and sort */}

                <div className="mb-6 flex flex-col gap-4 sm:flex-row">

                    <div className="relative flex-1">

                        <Search
                            size={20}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                            type="search"
                            aria-label="Search food"
                            value={search}
                            maxLength={100}
                            onChange={(event) =>
                                updateFilter(
                                    "search",
                                    event.target.value
                                )
                            }
                            placeholder="Search biryani, pizza, burgers..."
                            className="w-full rounded-xl border border-gray-200 bg-white py-4 pl-12 pr-4 outline-none focus:border-primary focus:ring-2 focus:ring-orange-100"
                        />

                    </div>

                    <select
                        aria-label="Sort menu"
                        value={sort}
                        onChange={(event) =>
                            updateFilter(
                                "sort",
                                event.target.value
                            )
                        }
                        className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary"
                    >

                        {sortOptions.map((option) => (

                            <option
                                key={option.value}
                                value={option.value}
                            >
                                {option.label}
                            </option>

                        ))}

                    </select>

                    <button
                        type="button"
                        aria-expanded={showFilters}
                        onClick={() =>
                            setShowFilters(!showFilters)
                        }
                        className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 font-semibold lg:hidden"
                    >

                        <SlidersHorizontal size={18} />

                        Filters

                    </button>

                </div>

                {/* Main layout */}

                <div className="grid items-start gap-8 lg:grid-cols-[250px_minmax(0,1fr)]">

                    {/* Filter sidebar */}

                    <aside
                        className={`${
                            showFilters ? "block" : "hidden"
                        } rounded-2xl border border-gray-100 bg-white p-5 shadow-sm lg:sticky lg:top-24 lg:block`}
                    >

                        <div className="flex items-center justify-between">

                            <h2 className="flex items-center gap-2 font-bold">

                                <SlidersHorizontal size={18} />

                                Filters

                            </h2>

                            {hasFilters && (

                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="text-xs font-semibold text-primary"
                                >
                                    Clear All
                                </button>

                            )}

                        </div>

                        {/* Categories */}

                        <div className="mt-6 border-t border-gray-100 pt-5">

                            <h3 className="mb-4 text-sm font-bold">
                                Categories
                            </h3>

                            <div className="space-y-3">

                                <label className="flex cursor-pointer items-center gap-3 text-sm">

                                    <input
                                        type="radio"
                                        name="category"
                                        checked={categoryId === ""}
                                        onChange={() =>
                                            updateFilter(
                                                "categoryId",
                                                ""
                                            )
                                        }
                                        className="accent-primary"
                                    />

                                    All Categories

                                </label>

                                {categories.map((category) => (

                                    <label
                                        key={category.id}
                                        className="flex cursor-pointer items-center gap-3 text-sm"
                                    >

                                        <input
                                            type="radio"
                                            name="category"
                                            checked={
                                                categoryId ===
                                                String(category.id)
                                            }
                                            onChange={() =>
                                                updateFilter(
                                                    "categoryId",
                                                    category.id
                                                )
                                            }
                                            className="accent-primary"
                                        />

                                        {category.name}

                                    </label>

                                ))}

                                {categoryError && (

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setRetryCount(
                                                (count) => count + 1
                                            )
                                        }
                                        className="text-xs text-red-600"
                                    >
                                        {categoryError} Retry
                                    </button>

                                )}

                            </div>

                        </div>

                        {/* Food preference */}

                        <div className="mt-6 border-t border-gray-100 pt-5">

                            <h3 className="mb-4 text-sm font-bold">
                                Food Preference
                            </h3>

                            <div className="space-y-3">

                                {[
                                    { value: "", label: "All Food" },
                                    { value: "true", label: "Vegetarian" },
                                    { value: "false", label: "Non-Vegetarian" },
                                ].map((option) => (

                                    <label
                                        key={option.label}
                                        className="flex cursor-pointer items-center gap-3 text-sm"
                                    >

                                        <input
                                            type="radio"
                                            name="food-type"
                                            checked={
                                                isVeg === option.value
                                            }
                                            onChange={() =>
                                                updateFilter(
                                                    "isVeg",
                                                    option.value
                                                )
                                            }
                                            className="accent-primary"
                                        />

                                        {option.label}

                                    </label>

                                ))}

                            </div>

                        </div>

                        {/* Price range */}

                        <div className="mt-6 border-t border-gray-100 pt-5">

                            <h3 className="mb-4 text-sm font-bold">
                                Price Range (₹)
                            </h3>

                            <div className="space-y-3">

                                <input
                                    type="number"
                                    aria-label="Minimum price"
                                    min="0"
                                    step="0.01"
                                    placeholder="Minimum price"
                                    value={minPrice}
                                    onChange={(event) =>
                                        updateFilter(
                                            "minPrice",
                                            event.target.value
                                        )
                                    }
                                    className={selectClass}
                                />

                                <input
                                    type="number"
                                    aria-label="Maximum price"
                                    min="0"
                                    step="0.01"
                                    placeholder="Maximum price"
                                    value={maxPrice}
                                    onChange={(event) =>
                                        updateFilter(
                                            "maxPrice",
                                            event.target.value
                                        )
                                    }
                                    className={selectClass}
                                />

                            </div>

                        </div>

                    </aside>

                    {/* Food results */}

                    <div className="min-w-0">

                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                            <p className="text-sm text-gray-500">

                                {!loading && !error && !invalidPrice
                                    ? `${pagination?.total ?? items.length} dishes found`
                                    : "Explore available dishes"}

                            </p>

                            {hasFilters && (

                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="flex items-center gap-2 rounded-lg bg-primary-light px-3 py-2 text-xs font-semibold text-primary"
                                >

                                    <X size={14} />

                                    Reset Filters

                                </button>

                            )}

                        </div>

                        {invalidPrice ? (

                            <EmptyState
                                icon={AlertCircle}
                                title="Invalid price range"
                                description="Enter non-negative prices. The maximum price must not be less than the minimum price."
                                actionLabel="Reset Filters"
                                onAction={clearFilters}
                            />

                        ) : loading ? (

                            <Loader message="Loading delicious food..." />

                        ) : error ? (

                            <EmptyState
                                icon={RefreshCw}
                                title="Unable to load menu"
                                description={error}
                                actionLabel="Try Again"
                                onAction={() =>
                                    setRetryCount(
                                        (count) => count + 1
                                    )
                                }
                            />

                        ) : items.length === 0 ? (

                            <EmptyState
                                icon={UtensilsCrossed}
                                title="No dishes found"
                                description="Try another search or change your filters."
                                actionLabel="Clear Filters"
                                onAction={clearFilters}
                            />

                        ) : (

                            <>

                                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

                                    {items.map((item) => (

                                        <FoodCard
                                            key={item.id}
                                            item={item}
                                        />

                                    ))}

                                </div>

                                <Pagination
                                    page={page}
                                    totalPages={
                                        pagination?.totalPages || 1
                                    }
                                    onPageChange={(nextPage) =>
                                        updateFilter(
                                            "page",
                                            nextPage
                                        )
                                    }
                                />

                            </>

                        )}

                    </div>

                </div>

            </section>

        </>
    );
}