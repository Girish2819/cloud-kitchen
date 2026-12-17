import {
    Routes,
    Route,
    Navigate,
} from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute.jsx";
import PublicRoute from "./PublicRoute.jsx";

import AuthLayout from "../layouts/AuthLayout.jsx";
import CustomerLayout from "../layouts/CustomerLayout.jsx";

import Login from "../pages/auth/Login.jsx";
import Register from "../pages/auth/Register.jsx";

import Home from "../pages/customer/Home.jsx";
import Menu from "../pages/customer/Menu.jsx";
import FoodDetails from "../pages/customer/FoodDetails.jsx";
import Cart from "../pages/customer/Cart.jsx";

import Dashboard from "../pages/admin/Dashboard.jsx";

import NotFound from "../pages/NotFound.jsx";

export default function AppRoutes() {

    return (
        <Routes>

            {/* Customer website */}

            <Route element={<CustomerLayout />}>

                {/* Public customer pages */}

                <Route
                    path="/"
                    element={<Home />}
                />

                <Route
                    path="/menu"
                    element={<Menu />}
                />

                <Route
                    path="/menu/:id"
                    element={<FoodDetails />}
                />

                {/* Protected customer pages */}

                <Route
                    element={
                        <ProtectedRoute
                            allowedRoles={["customer"]}
                        />
                    }
                >

                    <Route
                        path="/cart"
                        element={<Cart />}
                    />

                </Route>

            </Route>

            {/* Public authentication pages */}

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

            {/* Protected admin pages */}

            <Route
                element={
                    <ProtectedRoute
                        allowedRoles={["admin"]}
                    />
                }
            >

                <Route
                    path="/admin"
                    element={
                        <Navigate
                            to="/admin/dashboard"
                            replace
                        />
                    }
                />

                <Route
                    path="/admin/dashboard"
                    element={<Dashboard />}
                />

            </Route>

            {/* Page not found */}

            <Route
                path="*"
                element={<NotFound />}
            />

        </Routes>
    );
}