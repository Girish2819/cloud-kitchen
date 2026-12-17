import { useState, useEffect, useRef } from "react";

import CartButton from "./CartButton.jsx";

import {
    Link,
    NavLink,
    useNavigate,
} from "react-router-dom";

import {
    ChefHat,
    Menu,
    X,
    User,
    ChevronDown,
    LogOut,
    Package,
    MapPin,
    CreditCard,
    LayoutDashboard,
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth.js";

import toast from "react-hot-toast";

const navLinks = [
    { name: "Home", path: "/" },
    { name: "Menu", path: "/menu" },
];

const customerLinks = [
    { name: "My Profile", path: "/profile", icon: User },
    { name: "My Orders", path: "/orders", icon: Package },
    { name: "My Addresses", path: "/addresses", icon: MapPin },
    { name: "My Payments", path: "/payments", icon: CreditCard },
];

export default function Navbar() {

    const {
        user,
        loading,
        isAuthenticated,
        isAdmin,
        logout,
    } = useAuth();

    const navigate = useNavigate();

    const [mobileOpen, setMobileOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);

    const profileRef = useRef(null);

    // Close dropdown on outside click or Escape.

    useEffect(() => {

        const handleOutsideClick = (event) => {

            if (
                profileRef.current &&
                !profileRef.current.contains(event.target)
            ) {
                setProfileOpen(false);
            }

        };

        const handleEscape = (event) => {

            if (event.key === "Escape") {
                setProfileOpen(false);
                setMobileOpen(false);
            }

        };

        document.addEventListener(
            "mousedown",
            handleOutsideClick
        );

        document.addEventListener(
            "keydown",
            handleEscape
        );

        return () => {

            document.removeEventListener(
                "mousedown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleEscape
            );

        };

    }, []);

    // Logout.

    const handleLogout = () => {

        logout();

        setProfileOpen(false);
        setMobileOpen(false);

        toast.success("Logged out successfully");

        navigate("/", { replace: true });

    };

    // Close navigation menus.

    const closeMenus = () => {

        setMobileOpen(false);
        setProfileOpen(false);

    };

    const navClass = ({ isActive }) =>
        `text-sm font-semibold transition ${
            isActive
                ? "text-primary"
                : "text-gray-600 hover:text-primary"
        }`;

    const accountLinks = isAdmin
        ? [
            {
                name: "Admin Dashboard",
                path: "/admin/dashboard",
                icon: LayoutDashboard,
            },
        ]
        : customerLinks;

    return (
        <header className="sticky top-0 z-50 border-b border-gray-100 bg-white shadow-sm">

            <nav className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-5 px-4 sm:px-6 lg:px-8">

                {/* Brand */}

                <Link
                    to="/"
                    onClick={closeMenus}
                    className="flex shrink-0 items-center gap-2"
                >

                    <div className="rounded-xl bg-primary p-2 text-white">

                        <ChefHat size={28} />

                    </div>

                    <span className="text-xl font-bold text-gray-900">

                        Cloud<span className="text-primary">Kitchen</span>

                    </span>

                </Link>

                {/* Desktop navigation */}

                <div className="hidden items-center gap-8 md:flex">

                    {navLinks.map((link) => (

                        <NavLink
                            key={link.path}
                            to={link.path}
                            end={link.path === "/"}
                            className={navClass}
                        >

                            {link.name}

                        </NavLink>

                    ))}

                </div>

                {/* Desktop actions */}

                <div className="hidden items-center gap-5 md:flex">

                    {/* Dynamic shopping cart */}

                    {!isAdmin && (

                        <CartButton
                            onClick={closeMenus}
                        />

                    )}

                    {/* Authentication */}

                    {loading ? (

                        <div className="h-10 w-24 animate-pulse rounded-xl bg-gray-100" />

                    ) : isAuthenticated ? (

                        <div
                            ref={profileRef}
                            className="relative"
                        >

                            {/* Profile button */}

                            <button
                                type="button"
                                aria-expanded={profileOpen}
                                onClick={() =>
                                    setProfileOpen(
                                        (previous) => !previous
                                    )
                                }
                                className="flex items-center gap-3 rounded-xl border border-gray-200 px-3 py-2 hover:border-primary"
                            >

                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-light font-bold text-primary">

                                    {user.name?.charAt(0).toUpperCase()}

                                </div>

                                <span className="max-w-28 truncate text-sm font-semibold">

                                    {user.name}

                                </span>

                                <ChevronDown
                                    size={16}
                                    className={`transition ${
                                        profileOpen
                                            ? "rotate-180"
                                            : ""
                                    }`}
                                />

                            </button>

                            {/* Profile dropdown */}

                            {profileOpen && (

                                <div className="absolute right-0 top-full mt-3 w-64 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl">

                                    <div className="border-b border-gray-100 p-4">

                                        <p className="truncate font-semibold">

                                            {user.name}

                                        </p>

                                        <p className="truncate text-xs text-gray-500">

                                            {user.email}

                                        </p>

                                        <span className="mt-2 inline-block rounded-full bg-primary-light px-3 py-1 text-xs capitalize text-primary">

                                            {user.role}

                                        </span>

                                    </div>

                                    <div className="p-2">

                                        {accountLinks.map(
                                            ({ name, path, icon: Icon }) => (

                                                <Link
                                                    key={path}
                                                    to={path}
                                                    onClick={closeMenus}
                                                    className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-gray-700 hover:bg-primary-light hover:text-primary"
                                                >

                                                    <Icon size={18} />

                                                    {name}

                                                </Link>

                                            )
                                        )}

                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-red-600 hover:bg-red-50"
                                        >

                                            <LogOut size={18} />

                                            Logout

                                        </button>

                                    </div>

                                </div>

                            )}

                        </div>

                    ) : (

                        <>

                            <Link
                                to="/login"
                                className="text-sm font-semibold text-gray-700 hover:text-primary"
                            >

                                Login

                            </Link>

                            <Link
                                to="/register"
                                className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark"
                            >

                                Register

                            </Link>

                        </>

                    )}

                </div>

                {/* Mobile actions */}

                <div className="flex items-center gap-3 md:hidden">

                    {/* Dynamic mobile shopping cart */}

                    {!isAdmin && (

                        <CartButton
                            onClick={closeMenus}
                        />

                    )}

                    {/* Mobile menu toggle */}

                    <button
                        type="button"
                        aria-label={
                            mobileOpen
                                ? "Close navigation"
                                : "Open navigation"
                        }
                        aria-expanded={mobileOpen}
                        onClick={() =>
                            setMobileOpen(
                                (previous) => !previous
                            )
                        }
                        className="rounded-lg p-2 text-gray-700 hover:bg-gray-100"
                    >

                        {mobileOpen ? <X /> : <Menu />}

                    </button>

                </div>

            </nav>

            {/* Mobile navigation */}

            {mobileOpen && (

                <div className="max-h-[calc(100dvh-5rem)] overflow-y-auto border-t border-gray-100 bg-white p-5 md:hidden">

                    <div className="flex flex-col gap-5">

                        {navLinks.map((link) => (

                            <NavLink
                                key={link.path}
                                to={link.path}
                                end={link.path === "/"}
                                className={navClass}
                                onClick={closeMenus}
                            >

                                {link.name}

                            </NavLink>

                        ))}

                    </div>

                    {/* Mobile account section */}

                    <div className="mt-5 border-t border-gray-100 pt-5">

                        {loading ? (

                            <p className="text-sm text-gray-500">

                                Checking session...

                            </p>

                        ) : isAuthenticated ? (

                            <div className="space-y-4">

                                <div className="rounded-xl bg-primary-light p-4">

                                    <p className="font-semibold">

                                        {user.name}

                                    </p>

                                    <p className="break-all text-sm text-gray-500">

                                        {user.email}

                                    </p>

                                </div>

                                {accountLinks.map(
                                    ({ name, path, icon: Icon }) => (

                                        <Link
                                            key={path}
                                            to={path}
                                            onClick={closeMenus}
                                            className="flex items-center gap-3 text-sm text-gray-700"
                                        >

                                            <Icon size={18} />

                                            {name}

                                        </Link>

                                    )
                                )}

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="flex items-center gap-3 text-sm font-semibold text-red-600"
                                >

                                    <LogOut size={18} />

                                    Logout

                                </button>

                            </div>

                        ) : (

                            <div className="grid grid-cols-2 gap-3">

                                <Link
                                    to="/login"
                                    onClick={closeMenus}
                                    className="rounded-xl border border-primary py-3 text-center font-semibold text-primary"
                                >

                                    Login

                                </Link>

                                <Link
                                    to="/register"
                                    onClick={closeMenus}
                                    className="rounded-xl bg-primary py-3 text-center font-semibold text-white"
                                >

                                    Register

                                </Link>

                            </div>

                        )}

                    </div>

                </div>

            )}

        </header>
    );
}