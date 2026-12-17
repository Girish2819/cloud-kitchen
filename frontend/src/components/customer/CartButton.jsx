import { Link } from "react-router-dom";
import { ShoppingCart } from "lucide-react";

import { useCart } from "../../hooks/useCart.js";

export default function CartButton({
    className = "",
    onClick,
}) {
    const { cartCount } = useCart();

    return (
        <Link
            to="/cart"
            onClick={onClick}
            aria-label={`Shopping cart, ${cartCount} items`}
            className={`relative inline-flex h-11 w-11 items-center justify-center rounded-xl text-gray-700 transition hover:bg-primary-light hover:text-primary ${className}`}
        >
            <ShoppingCart size={24} />

            {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {cartCount > 99 ? "99+" : cartCount}
                </span>
            )}
        </Link>
    );
}