import {
    Routes,
    Route,
    Navigate,
} from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute.jsx";
import PublicRoute from "./PublicRoute.jsx";

import AuthLayout from "../layouts/AuthLayout.jsx";
import CustomerLayout from "../layouts/CustomerLayout.jsx";
import AdminLayout from "../layouts/AdminLayout.jsx";

import Login from "../pages/auth/Login.jsx";
import Register from "../pages/auth/Register.jsx";

import Home from "../pages/customer/Home.jsx";
import Menu from "../pages/customer/Menu.jsx";
import FoodDetails from "../pages/customer/FoodDetails.jsx";
import Cart from "../pages/customer/Cart.jsx";
import Addresses from "../pages/customer/Addresses.jsx";
import Checkout from "../pages/customer/Checkout.jsx";
import OrderSuccess from "../pages/customer/OrderSuccess.jsx";
import Orders from "../pages/customer/Orders.jsx";
import OrderDetails from "../pages/customer/OrderDetails.jsx";
import Payments from "../pages/customer/Payments.jsx";
import Profile from "../pages/customer/Profile.jsx";
import MenuItems from "../pages/admin/MenuItems.jsx";
import Dashboard from "../pages/admin/Dashboard.jsx";
import Categories from "../pages/admin/Categories.jsx";
import NotFound from "../pages/NotFound.jsx";
import AdminOrders from "../pages/admin/Orders.jsx";
import AdminOrderDetails from "../pages/admin/OrderDetails.jsx";

// Temporary placeholder for upcoming admin pages.

function AdminPlaceholder({ title }) {

    return (
        <section className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">

            <h1 className="text-2xl font-bold text-gray-900">

                {title}

            </h1>

            <p className="mt-3 text-gray-500">

                This module will be implemented in the upcoming phase.

            </p>

        </section>
    );
}

export default function AppRoutes() {

    return (
        <Routes>

            {/* Customer website */}

            <Route element={<CustomerLayout />}>

                <Route path="/" element={<Home />} />

                <Route path="/menu" element={<Menu />} />

                <Route
                    path="/menu/:id"
                    element={<FoodDetails />}
                />

                <Route
                    element={
                        <ProtectedRoute
                            allowedRoles={["customer"]}
                        />
                    }
                >

                    <Route path="/cart" element={<Cart />} />

                    <Route
                        path="/addresses"
                        element={<Addresses />}
                    />

                    <Route
                        path="/checkout"
                        element={<Checkout />}
                    />

                    <Route
                        path="/order-success/:id"
                        element={<OrderSuccess />}
                    />

                    <Route
                        path="/orders"
                        element={<Orders />}
                    />

                    <Route
                        path="/orders/:id"
                        element={<OrderDetails />}
                    />

                    <Route
                        path="/payments"
                        element={<Payments />}
                    />

                    <Route
                        path="/profile"
                        element={<Profile />}
                    />

                </Route>

            </Route>

            {/* Authentication */}

            <Route element={<PublicRoute />}>

                <Route element={<AuthLayout />}>

                    <Route
                        path="/login"
                        element={<Login />}
                    />

                    <Route
                        path="/register"
                        element={<Register />}
                    />

                </Route>

            </Route>

            {/* Protected admin routes */}

            <Route
                element={
                    <ProtectedRoute
                        allowedRoles={["admin"]}
                    />
                }
            >

                <Route
                    path="/admin"
                    element={<AdminLayout />}
                >

                    <Route
                        index
                        element={
                            <Navigate
                                to="/admin/dashboard"
                                replace
                            />
                        }
                    />

                    <Route
                        path="dashboard"
                        element={<Dashboard />}
                    />

                   <Route
    path="categories"
    element={<Categories />}
/>

                   <Route
    path="menu-items"
    element={<MenuItems />}
/>

                    <Route
    path="orders"
    element={<AdminOrders />}
/>
 <Route
    path="orders/:id"
    element={<AdminOrderDetails />}
/>

                    <Route
                        path="payments"
                        element={
                            <AdminPlaceholder
                                title="Payment Management"
                            />
                        }
                    />

                    <Route
                        path="*"
                        element={<NotFound />}
                    />

                </Route>

            </Route>

            {/* Not found */}

            <Route
                path="*"
                element={<NotFound />}
            />

        </Routes>
    );
}