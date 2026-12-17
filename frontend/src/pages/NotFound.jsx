import { Link } from "react-router-dom";

import { ChefHat } from "lucide-react";

export default function NotFound() {

    return (
        <main className="flex min-h-screen items-center justify-center bg-primary-light p-6">

            <div className="text-center">

                <ChefHat
                    size={64}
                    className="mx-auto text-primary"
                />

                <h1 className="mt-5 text-7xl font-bold text-primary">
                    404
                </h1>

                <h2 className="mt-4 text-2xl font-semibold">
                    Page not found
                </h2>

                <p className="mt-2 text-gray-500">
                    The page you are looking for does not exist.
                </p>

                <Link
                    to="/"
                    className="mt-8 inline-block rounded-xl bg-primary px-6 py-3 font-semibold text-white"
                >
                    Back to homepage
                </Link>

            </div>

        </main>
    );
}