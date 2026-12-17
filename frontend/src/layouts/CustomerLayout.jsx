import { Outlet } from "react-router-dom";

import Navbar from "../components/customer/Navbar.jsx";

import Footer from "../components/customer/Footer.jsx";

export default function CustomerLayout() {

    return (
        <div className="flex min-h-screen flex-col bg-gray-50">

            <Navbar />

            <main className="flex-1">

                <Outlet />

            </main>

            <Footer />

        </div>
    );
}