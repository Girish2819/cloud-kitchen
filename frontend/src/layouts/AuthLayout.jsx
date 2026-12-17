import { Outlet, Link } from "react-router-dom";

import {
    ChefHat,
    Truck,
    Utensils,
    ShieldCheck,
} from "lucide-react";

const CURRENT_YEAR = new Date().getFullYear();

export default function AuthLayout() {

    const features = [
        {
            icon: Utensils,
            title: "Freshly prepared food",
        },
        {
            icon: Truck,
            title: "Fast doorstep delivery",
        },
        {
            icon: ShieldCheck,
            title: "Secure and easy ordering",
        },
    ];

    return (
        <main className="min-h-screen grid lg:grid-cols-2">

            {/* Left branding section */}

            <section className="relative hidden overflow-hidden bg-gradient-to-br from-orange-500 to-orange-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">

                <Link
                    to="/"
                    className="flex items-center gap-3 text-2xl font-bold"
                >
                    <ChefHat size={36} />

                    Cloud Kitchen
                </Link>

                <div className="max-w-lg">

                    <h1 className="text-5xl font-bold leading-tight">
                        Good food.
                        <br />
                        Great moments.
                    </h1>

                    <p className="mt-6 text-lg text-orange-100">
                        Discover delicious meals prepared
                        with care and delivered fresh
                        to your doorstep.
                    </p>

                    <div className="mt-10 space-y-5">

                        {features.map(({ icon: Icon, title }) => (

                            <div
                                key={title}
                                className="flex items-center gap-4"
                            >

                                <div className="rounded-xl bg-white/15 p-3">
                                    <Icon size={22} />
                                </div>

                                <span className="font-medium">
                                    {title}
                                </span>

                            </div>

                        ))}

                    </div>

                </div>

                <p className="text-sm text-orange-100">
    © {CURRENT_YEAR} Cloud Kitchen.
    All rights reserved.
</p>

            </section>


            {/* Right authentication section */}

            <section className="flex min-h-screen flex-col items-center justify-center bg-white p-6 sm:p-12">

                <Link
                    to="/"
                    className="mb-8 flex items-center gap-2 text-xl font-bold text-primary lg:hidden"
                >
                    <ChefHat size={30} />

                    Cloud Kitchen
                </Link>

                <div className="w-full max-w-md">

                    <Outlet />

                </div>

            </section>

        </main>
    );
}