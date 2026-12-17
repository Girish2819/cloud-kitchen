import { ShieldCheck, LogOut } from "lucide-react";

import { useAuth } from "../../hooks/useAuth.js";

import Button from "../../components/common/Button.jsx";


export default function Dashboard() {

    const { user, logout } = useAuth();

    return (
        <main className="min-h-screen bg-gray-100 p-6">

            <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm">

                <div className="flex items-center gap-4">

                    <div className="rounded-xl bg-orange-100 p-3 text-primary">
                        <ShieldCheck size={32} />
                    </div>

                    <div>

                        <h1 className="text-2xl font-bold">
                            Admin Dashboard
                        </h1>

                        <p className="text-sm text-gray-500">
                            Cloud Kitchen Management
                        </p>

                    </div>

                </div>

                <Button
                    variant="outline"
                    onClick={logout}
                >
                    <LogOut size={18} />

                    Logout
                </Button>

            </header>

            <section className="mt-6 rounded-2xl bg-white p-8 shadow-sm">

                <h2 className="text-2xl font-bold">
                    Welcome, {user?.name}
                </h2>

                <p className="mt-3 text-gray-500">
                    Email: {user?.email}
                </p>

                <p className="mt-2 text-gray-500">
                    Role: {user?.role}
                </p>

                <div className="mt-6 rounded-xl bg-green-50 p-4 text-green-700">
                    Admin authentication and protected routing are working.
                </div>

            </section>

        </main>
    );
}