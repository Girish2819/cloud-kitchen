import { Link } from "react-router-dom";
import { UtensilsCrossed, ArrowRight } from "lucide-react";

const categoryIcons = {
    biryani: "🍚",
    pizza: "🍕",
    burgers: "🍔",
    "north-indian": "🍛",
    beverages: "🥤",
    desserts: "🍰",
};

export default function CategoryCard({ category }) {
    return (
        <Link
            to={`/menu?categoryId=${category.id}`}
            className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
        >
            <div className="flex h-36 items-center justify-center overflow-hidden bg-primary-light">

                {category.image_url ? (
                    <img
                        src={category.image_url}
                        alt={category.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                ) : categoryIcons[category.slug] ? (
                    <span className="text-6xl transition group-hover:scale-110">
                        {categoryIcons[category.slug]}
                    </span>
                ) : (
                    <UtensilsCrossed
                        size={48}
                        className="text-primary"
                    />
                )}

            </div>

            <div className="p-5">

                <h3 className="text-lg font-bold text-gray-900">
                    {category.name}
                </h3>

                <p className="mt-2 line-clamp-2 text-sm text-gray-500">
                    {category.description ||
                        `Explore our ${category.name.toLowerCase()} menu.`}
                </p>

                <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-primary">

                    Explore Menu

                    <ArrowRight
                        size={16}
                        className="transition group-hover:translate-x-1"
                    />

                </div>

            </div>
        </Link>
    );
}