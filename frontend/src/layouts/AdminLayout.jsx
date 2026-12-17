import {
    useState,
    useEffect,
} from "react";

import {
    Outlet,
} from "react-router-dom";

import Sidebar
    from "../components/admin/Sidebar.jsx";

import AdminHeader
    from "../components/admin/AdminHeader.jsx";

export default function AdminLayout() {

    const [sidebarOpen, setSidebarOpen] =
        useState(false);

    const closeSidebar = () => {
        setSidebarOpen(false);
    };

    // Close sidebar when Escape is pressed.

    useEffect(() => {

        if (!sidebarOpen) return;

        const handleKeyDown = (event) => {

            if (event.key === "Escape") {
                setSidebarOpen(false);
            }
        };

        window.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {

            window.removeEventListener(
                "keydown",
                handleKeyDown
            );

        };

    }, [sidebarOpen]);

    return (
        <div className="min-h-screen bg-gray-50">

            {/* Admin sidebar */}

            <Sidebar
                isOpen={sidebarOpen}
                onClose={closeSidebar}
            />

            {/* Main admin workspace */}

            <div className="flex min-h-screen min-w-0 flex-col lg:ml-64">

                <AdminHeader
                    sidebarOpen={sidebarOpen}
                    onMenuClick={() =>
                        setSidebarOpen(
                            (previous) => !previous
                        )
                    }
                />

                {/* Dynamic admin pages */}

                <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">

                    <Outlet />

                </main>

                {/* Admin footer */}

                <footer className="border-t border-gray-200 bg-white px-6 py-4">

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">

                        <p>
                            Cloud Kitchen Management System
                        </p>

                        <p>
                            Admin Portal · Version 1.0
                        </p>

                    </div>

                </footer>

            </div>

        </div>
    );
}