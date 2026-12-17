import { Link } from "react-router-dom";

import {
    ChefHat,
    Heart,
} from "lucide-react";

const CURRENT_YEAR = new Date().getFullYear();

const quickLinks = [
    { name: "Home", path: "/" },
    { name: "Our Menu", path: "/menu" },
];

const accountLinks = [
    { name: "My Account", path: "/profile" },
    { name: "My Orders", path: "/orders" },
    { name: "My Addresses", path: "/addresses" },
    { name: "My Cart", path: "/cart" },
];

export default function Footer() {

    return (
        <footer className="bg-gray-950 text-gray-300">

            <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">

                {/* Brand */}

                <div>

                    <Link
                        to="/"
                        className="flex items-center gap-3 text-xl font-bold text-white"
                    >
                        <ChefHat
                            size={32}
                            className="text-primary"
                        />

                        Cloud Kitchen
                    </Link>

                    <p className="mt-5 text-sm leading-7 text-gray-400">
                        Delicious meals, freshly prepared
                        and delivered to your doorstep.
                        Enjoy your favourite food from
                        the comfort of your home.
                    </p>

                </div>

                {/* Quick links */}

                <div>

                    <h3 className="mb-5 font-semibold text-white">
                        Quick Links
                    </h3>

                    <div className="space-y-3">

                        {quickLinks.map((link) => (

                            <Link
                                key={link.path}
                                to={link.path}
                                className="block text-sm text-gray-400 transition hover:text-primary"
                            >
                                {link.name}
                            </Link>

                        ))}

                    </div>

                </div>

                {/* Account links */}

                <div>

                    <h3 className="mb-5 font-semibold text-white">
                        My Account
                    </h3>

                    <div className="space-y-3">

                        {accountLinks.map((link) => (

                            <Link
                                key={link.path}
                                to={link.path}
                                className="block text-sm text-gray-400 transition hover:text-primary"
                            >
                                {link.name}
                            </Link>

                        ))}

                    </div>

                </div>

                {/* About */}

                <div>

                    <h3 className="mb-5 font-semibold text-white">
                        Our Kitchen
                    </h3>

                    <p className="text-sm leading-7 text-gray-400">
                        Fresh ingredients, delicious recipes
                        and convenient online ordering.
                    </p>

                    <div className="mt-5 inline-flex rounded-lg bg-white/10 px-4 py-2 text-sm">
                        Cash on Delivery
                    </div>

                </div>

            </div>

            <div className="border-t border-white/10">

                <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 text-sm text-gray-400 sm:flex-row">

                    <p>
                        © {CURRENT_YEAR} Cloud Kitchen.
                        All rights reserved.
                    </p>

                    <p className="flex items-center gap-2">
                        Made with
                        <Heart
                            size={15}
                            className="fill-primary text-primary"
                        />
                        for food lovers.
                    </p>

                </div>

            </div>

        </footer>
    );
}