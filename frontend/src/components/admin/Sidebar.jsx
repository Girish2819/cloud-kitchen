import {
    NavLink,
    Link,
    useNavigate,
} from "react-router-dom";

import {
    ChefHat,
    LayoutDashboard,
    Layers,
    Utensils,
    ShoppingBag,
    Wallet,
    ExternalLink,
    LogOut,
    X,
} from "lucide-react";

import toast from "react-hot-toast";

import {
    useAuth,
} from "../../hooks/useAuth.js";

const NAVIGATION_ITEMS = [
    {
        label: "Dashboard",
        path: "/admin/dashboard",
        icon: LayoutDashboard,
    },
    {
        label: "Categories",
        path: "/admin/categories",
        icon: Layers,
    },
    {
        label: "Menu Items",
        path: "/admin/menu-items",
        icon: Utensils,
    },
    {
        label: "Orders",
        path: "/admin/orders",
        icon: ShoppingBag,
    },
    {
        label: "Payments",
        path: "/admin/payments",
        icon: Wallet,
    },
];

export default function Sidebar({
    isOpen = false,
    onClose,
}) {

    const { logout } = useAuth();

    const navigate = useNavigate();

    const handleLogout = () => {

        logout();

        onClose?.();

        toast.success("Logged out successfully.");

        navigate("/login", {
            replace: true,
        });
    };

    return (
        <>
            {/* Mobile overlay */}

            {isOpen && (
                <button
                    type="button"
                    aria-label="Close navigation"
                    onClick={onClose}
                    className="fixed inset-0 z-40 bg-black/50 lg:hidden"
                />
            )}

            {/* Sidebar */}

            <aside
                id="admin-sidebar"
                className={`
                    fixed inset-y-0 left-0 z-50
                    flex w-64 flex-col
                    bg-gray-900 text-white
                    transition-transform duration-300
                    lg:translate-x-0
                    ${isOpen
                        ? "translate-x-0"
                        : "-translate-x-full invisible lg:visible"}
                `}
            >

                {/* Brand */}

                <div className="flex h-20 shrink-0 items-center justify-between border-b border-gray-800 px-5">

                    <Link
                        to="/admin/dashboard"
                        onClick={onClose}
                        className="flex items-center gap-3"
                    >

                        <div className="rounded-xl bg-orange-600 p-2.5">

                            <ChefHat size={26} />

                        </div>

                        <div>

                            <h1 className="text-lg font-extrabold">
                                Cloud Kitchen
                            </h1>

                            <p className="text-xs text-gray-400">
                                Management Panel
                            </p>

                        </div>

                    </Link>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close sidebar"
                        className="rounded-lg p-1 text-gray-400 hover:bg-gray-800 hover:text-white lg:hidden"
                    >
                        <X size={22} />
                    </button>

                </div>

                {/* Navigation */}

                <nav
                    aria-label="Admin navigation"
                    className="flex-1 overflow-y-auto px-4 py-6"
                >

                    <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                        Management
                    </p>

                    <div className="space-y-2">

                        {NAVIGATION_ITEMS.map((item) => {

                            const Icon = item.icon;

                            return (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    onClick={onClose}
                                    className={({ isActive }) =>
                                        `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                                            isActive
                                                ? "bg-orange-600 text-white shadow-lg"
                                                : "text-gray-300 hover:bg-gray-800 hover:text-white"
                                        }`
                                    }
                                >

                                    <Icon
                                        size={20}
                                        className="shrink-0"
                                    />

                                    {item.label}

                                </NavLink>
                            );
                        })}

                    </div>

                </nav>

                {/* Bottom navigation */}

                <div className="space-y-2 border-t border-gray-800 p-4">

                    <Link
                        to="/"
                        onClick={onClose}
                        className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-300 transition hover:bg-gray-800 hover:text-white"
                    >

                        <ExternalLink size={20} />

                        View Website

                    </Link>

                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-300 transition hover:bg-red-500/10 hover:text-red-200"
                    >

                        <LogOut size={20} />

                        Logout

                    </button>

                    <p className="px-4 pt-2 text-xs text-gray-500">
                        Cloud Kitchen Admin
                    </p>

                </div>

            </aside>

        </>
    );
}