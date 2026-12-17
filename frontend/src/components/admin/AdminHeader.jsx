import {
    useLocation,
} from "react-router-dom";

import {
    Menu,
    ShieldCheck,
} from "lucide-react";

import {
    useAuth,
} from "../../hooks/useAuth.js";

const PAGE_TITLES = {
    "/admin/dashboard": "Dashboard",
    "/admin/categories": "Categories",
    "/admin/menu-items": "Menu Items",
    "/admin/orders": "Orders",
    "/admin/payments": "Payments",
};

function getPageTitle(pathname) {

    if (PAGE_TITLES[pathname]) {
        return PAGE_TITLES[pathname];
    }

    if (pathname.startsWith("/admin/orders/")) {
        return "Order Details";
    }

    return "Admin Panel";
}

export default function AdminHeader({
    onMenuClick,
    sidebarOpen = false,
}) {

    const { user } = useAuth();

    const location = useLocation();

    const title = getPageTitle(
        location.pathname
    );

    const initials =
        user?.name
            ?.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) =>
                part.charAt(0).toUpperCase()
            )
            .join("") || "A";

    return (
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between gap-4 border-b border-gray-200 bg-white px-4 shadow-sm sm:px-6 lg:px-8">

            {/* Left section */}

            <div className="flex min-w-0 items-center gap-4">

                <button
                    type="button"
                    onClick={onMenuClick}
                    aria-label="Open navigation"
                    aria-controls="admin-sidebar"
                    aria-expanded={sidebarOpen}
                    className="rounded-xl border border-gray-200 p-2.5 text-gray-700 transition hover:bg-gray-100 lg:hidden"
                >

                    <Menu size={23} />

                </button>

                <div className="min-w-0">

                    <h2 className="truncate text-xl font-extrabold text-gray-900 sm:text-2xl">

                        {title}

                    </h2>

                    <p className="hidden text-xs text-gray-500 sm:block">

                        Cloud Kitchen Management System

                    </p>

                </div>

            </div>

            {/* Right section */}

            <div className="flex shrink-0 items-center gap-3">

                <div className="hidden items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 md:flex">

                    <ShieldCheck size={15} />

                    Administrator

                </div>

                <div className="hidden h-9 w-px bg-gray-200 sm:block" />

                <div className="flex items-center gap-3">

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-light font-bold text-primary">

                        {initials}

                    </div>

                    <div className="hidden max-w-48 sm:block">

                        <p className="truncate text-sm font-bold text-gray-900">

                            {user?.name || "Admin"}

                        </p>

                        <p className="truncate text-xs text-gray-500">

                            {user?.email}

                        </p>

                    </div>

                </div>

            </div>

        </header>
    );
}