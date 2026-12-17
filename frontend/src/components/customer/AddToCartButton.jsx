import { ShoppingCart, LoaderCircle } from "lucide-react";

import {
    useNavigate,
    useLocation,
} from "react-router-dom";

import toast from "react-hot-toast";

import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";

export default function AddToCartButton({
    item,
    quantity = 1,
    className = "",
}) {
    const navigate = useNavigate();
    const location = useLocation();

    const {
        isAuthenticated,
        isCustomer,
        loading: authLoading,
    } = useAuth();

    const {
        addItem,
        updating,
        loading: cartLoading,
    } = useCart();

    const isAvailable =
        item.is_available &&
        item.category_is_active !== false;

    const handleAddToCart = async (event) => {
        event.preventDefault();
        event.stopPropagation();

        if (!isAuthenticated) {
            toast.error("Please log in to add items.");

            navigate("/login", {
                state: { from: location },
            });

            return;
        }

        if (!isCustomer) {
            toast.error("Only customers can place orders.");
            return;
        }

        if (!isAvailable) {
            toast.error("This food item is unavailable.");
            return;
        }

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 99
        ) {
            toast.error("Invalid quantity.");
            return;
        }

        try {
            await addItem(item.id, quantity);

            toast.success(`${item.name} added to cart!`);
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to add item to cart."
            );
        }
    };

    return (
        <button
            type="button"
            onClick={handleAddToCart}
            disabled={
                authLoading ||
                cartLoading ||
                updating ||
                !isAvailable
            }
            className={`flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
        >
            {updating ? (
                <LoaderCircle
                    size={18}
                    className="animate-spin"
                />
            ) : (
                <ShoppingCart size={18} />
            )}

            {!isAvailable
                ? "Unavailable"
                : updating
                    ? "Updating..."
                    : "Add to Cart"}
        </button>
    );
}