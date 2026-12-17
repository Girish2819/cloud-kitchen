import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    ArrowRight,
    ChefHat,
    Truck,
    ShieldCheck,
    UtensilsCrossed,
    AlertCircle,
    RefreshCw,
} from "lucide-react";

import CategoryCard from "../../components/customer/CategoryCard.jsx";
import FoodCard from "../../components/customer/FoodCard.jsx";
import Loader from "../../components/common/Loader.jsx";
import Button from "../../components/common/Button.jsx";

import {
    getCategories,
} from "../../services/category.service.js";

import {
    getFeaturedMenuItems,
    getMenuItems,
} from "../../services/menu.service.js";

const features = [
    {
        icon: ChefHat,
        title: "Freshly Prepared",
        description: "Delicious meals made with care.",
    },
    {
        icon: Truck,
        title: "Doorstep Delivery",
        description: "Enjoy food from the comfort of home.",
    },
    {
        icon: ShieldCheck,
        title: "Easy Ordering",
        description: "Simple checkout and cash on delivery.",
    },
];

export default function Home() {

    const [categories, setCategories] = useState([]);
    const [foodItems, setFoodItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryCount, setRetryCount] = useState(0);
    const [showFeatured, setShowFeatured] = useState(true);

    useEffect(() => {

        let active = true;

        const fetchHomeData = async () => {

            setLoading(true);
            setError("");

            try {

                const [categoryData, featuredData] =
                    await Promise.all([
                        getCategories(),
                        getFeaturedMenuItems({ limit: 8 }),
                    ]);

                let items = featuredData.items;
                let featured = true;

                // Show available dishes if no featured items exist.

                if (items.length === 0) {

                    const menuData = await getMenuItems({
                        limit: 8,
                        sort: "newest",
                    });

                    items = menuData.items;
                    featured = false;

                }

                if (active) {

                    setCategories(
                        Array.isArray(categoryData)
                            ? categoryData
                            : categoryData?.categories || []
                    );

                    setFoodItems(items);
                    setShowFeatured(featured);

                }

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        "Unable to load the menu. Please try again."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        fetchHomeData();

        return () => {
            active = false;
        };

    }, [retryCount]);

    return (
        <>

            {/* Hero section */}

            <section className="overflow-hidden bg-gradient-to-br from-orange-50 via-white to-orange-100">

                <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:px-8 lg:py-24">

                    <div>

                        <span className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-4 py-2 text-sm font-semibold text-primary">

                            <ChefHat size={18} />

                            Freshly prepared with care

                        </span>

                        <h1 className="mt-6 text-5xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-6xl lg:text-7xl">

                            Delicious food,

                            <span className="block text-primary">
                                delivered fresh.
                            </span>

                        </h1>

                        <p className="mt-6 max-w-xl text-lg leading-8 text-gray-600">

                            Discover your favourite meals,
                            freshly prepared in our kitchen
                            and delivered straight to your doorstep.

                        </p>

                        <div className="mt-8 flex flex-wrap gap-4">

                            <Link
                                to="/menu"
                                className="inline-flex items-center gap-3 rounded-xl bg-primary px-7 py-4 font-semibold text-white transition hover:bg-primary-dark"
                            >

                                Order Now

                                <ArrowRight size={20} />

                            </Link>

                            <a
                                href="#categories"
                                className="rounded-xl border border-primary px-7 py-4 font-semibold text-primary transition hover:bg-orange-100"
                            >
                                Explore Categories
                            </a>

                        </div>

                    </div>

                    {/* Hero illustration */}

                    <div className="relative flex min-h-80 items-center justify-center">

                        <div className="absolute h-72 w-72 rounded-full bg-orange-200/60 blur-3xl" />

                        <div className="relative grid grid-cols-2 gap-4 sm:gap-6">

                            {["🍛", "🍕", "🍔", "🍚"].map((food) => (

                                <div
                                    key={food}
                                    className="flex h-32 w-32 items-center justify-center rounded-3xl bg-white text-6xl shadow-lg sm:h-44 sm:w-44 sm:text-8xl"
                                >
                                    {food}
                                </div>

                            ))}

                        </div>

                    </div>

                </div>

            </section>

            {/* Service highlights */}

            <section className="border-y border-gray-100 bg-white">

                <div className="mx-auto grid max-w-7xl gap-8 px-6 py-10 md:grid-cols-3 lg:px-8">

                    {features.map(({ icon: Icon, title, description }) => (

                        <div
                            key={title}
                            className="flex items-center gap-4"
                        >

                            <div className="shrink-0 rounded-2xl bg-primary-light p-4 text-primary">
                                <Icon size={28} />
                            </div>

                            <div>

                                <h3 className="font-bold text-gray-900">
                                    {title}
                                </h3>

                                <p className="mt-1 text-sm text-gray-500">
                                    {description}
                                </p>

                            </div>

                        </div>

                    ))}

                </div>

            </section>

            {/* Loading and error states */}

            {loading ? (

                <Loader message="Preparing your menu..." />

            ) : error ? (

                <section className="mx-auto max-w-7xl px-6 py-16">

                    <div
                        role="alert"
                        className="rounded-2xl border border-red-100 bg-red-50 p-8 text-center"
                    >

                        <AlertCircle
                            size={36}
                            className="mx-auto text-red-500"
                        />

                        <p className="mt-4 text-red-600">
                            {error}
                        </p>

                        <Button
                            variant="outline"
                            className="mt-5"
                            onClick={() =>
                                setRetryCount((count) => count + 1)
                            }
                        >

                            <RefreshCw size={16} />

                            Try Again

                        </Button>

                    </div>

                </section>

            ) : (

                <>

                    {/* Dynamic categories */}

                    <section
                        id="categories"
                        className="mx-auto max-w-7xl scroll-mt-24 px-6 py-16 lg:px-8"
                    >

                        <div className="mb-8">

                            <span className="text-sm font-bold uppercase tracking-wider text-primary">
                                Explore our menu
                            </span>

                            <h2 className="mt-2 text-3xl font-bold text-gray-900 sm:text-4xl">
                                Shop by Category
                            </h2>

                            <p className="mt-3 text-gray-500">
                                Find something delicious for every craving.
                            </p>

                        </div>

                        {categories.length > 0 ? (

                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">

                                {categories.map((category) => (

                                    <CategoryCard
                                        key={category.id}
                                        category={category}
                                    />

                                ))}

                            </div>

                        ) : (

                            <p className="rounded-xl bg-white p-8 text-center text-gray-500">
                                No categories available right now.
                            </p>

                        )}

                    </section>

                    {/* Featured dishes */}

                    <section className="bg-orange-50/60">

                        <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">

                            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">

                                <div>

                                    <span className="text-sm font-bold uppercase tracking-wider text-primary">
                                        From our kitchen
                                    </span>

                                    <h2 className="mt-2 text-3xl font-bold text-gray-900 sm:text-4xl">

                                        {showFeatured
                                            ? "Featured Dishes"
                                            : "Explore Our Dishes"}

                                    </h2>

                                    <p className="mt-3 text-gray-500">
                                        Discover something delicious today.
                                    </p>

                                </div>

                                <Link
                                    to="/menu"
                                    className="flex items-center gap-2 font-semibold text-primary hover:text-primary-dark"
                                >

                                    View Full Menu

                                    <ArrowRight size={18} />

                                </Link>

                            </div>

                            {foodItems.length > 0 ? (

                                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

                                    {foodItems.map((item) => (

                                        <FoodCard
                                            key={item.id}
                                            item={item}
                                        />

                                    ))}

                                </div>

                            ) : (

                                <div className="rounded-2xl bg-white p-10 text-center">

                                    <UtensilsCrossed
                                        size={40}
                                        className="mx-auto text-gray-400"
                                    />

                                    <p className="mt-4 text-gray-500">
                                        No dishes available right now.
                                    </p>

                                </div>

                            )}

                        </div>

                    </section>

                </>

            )}

            {/* Call to action */}

            <section className="mx-auto max-w-7xl px-6 py-16 lg:px-8">

                <div className="rounded-3xl bg-gradient-to-r from-orange-500 to-orange-700 px-6 py-14 text-center text-white sm:px-12">

                    <ChefHat
                        size={48}
                        className="mx-auto"
                    />

                    <h2 className="mt-5 text-3xl font-bold sm:text-4xl">
                        Hungry? We've got you covered.
                    </h2>

                    <p className="mx-auto mt-4 max-w-xl text-orange-100">
                        Explore our menu and enjoy freshly
                        prepared meals from Cloud Kitchen.
                    </p>

                    <Link
                        to="/menu"
                        className="mt-7 inline-flex items-center gap-3 rounded-xl bg-white px-7 py-4 font-bold text-primary transition hover:bg-orange-50"
                    >

                        Explore Menu

                        <ArrowRight size={20} />

                    </Link>

                </div>

            </section>

        </>
    );
}