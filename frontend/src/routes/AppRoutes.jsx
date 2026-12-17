import {
    lazy,
    Suspense,
} from "react";

import {
    Routes,
    Route,
    Navigate,
    Outlet,
     useLocation,
} from "react-router-dom";

import { LoaderCircle } from "lucide-react";


// ===============================
// ROUTE PROTECTION
// ===============================

import ProtectedRoute from "./ProtectedRoute.jsx";
import PublicRoute from "./PublicRoute.jsx";


// ===============================
// LAYOUTS
// ===============================

import AuthLayout from "../layouts/AuthLayout.jsx";
import CustomerLayout from "../layouts/CustomerLayout.jsx";
import AdminLayout from "../layouts/AdminLayout.jsx";


// ===============================
// AUTHENTICATION PAGES
// ===============================

const Login = lazy(
    () => import("../pages/auth/Login.jsx")
);

const Register = lazy(
    () => import("../pages/auth/Register.jsx")
);


// ===============================
// CUSTOMER PAGES
// ===============================

const Home = lazy(
    () => import("../pages/customer/Home.jsx")
);

const Menu = lazy(
    () => import("../pages/customer/Menu.jsx")
);

const FoodDetails = lazy(
    () => import("../pages/customer/FoodDetails.jsx")
);

const Cart = lazy(
    () => import("../pages/customer/Cart.jsx")
);

const Addresses = lazy(
    () => import("../pages/customer/Addresses.jsx")
);

const Checkout = lazy(
    () => import("../pages/customer/Checkout.jsx")
);

const OrderSuccess = lazy(
    () => import("../pages/customer/OrderSuccess.jsx")
);

const Orders = lazy(
    () => import("../pages/customer/Orders.jsx")
);

const OrderDetails = lazy(
    () => import("../pages/customer/OrderDetails.jsx")
);

const Payments = lazy(
    () => import("../pages/customer/Payments.jsx")
);

const Profile = lazy(
    () => import("../pages/customer/Profile.jsx")
);


// ===============================
// ADMIN PAGES
// ===============================

const Dashboard = lazy(
    () => import("../pages/admin/Dashboard.jsx")
);

const Categories = lazy(
    () => import("../pages/admin/Categories.jsx")
);

const MenuItems = lazy(
    () => import("../pages/admin/MenuItems.jsx")
);

const AdminOrders = lazy(
    () => import("../pages/admin/Orders.jsx")
);

const AdminOrderDetails = lazy(
    () => import("../pages/admin/OrderDetails.jsx")
);

const AdminPayments = lazy(
    () => import("../pages/admin/Payments.jsx")
);


// ===============================
// NOT FOUND PAGE
// ===============================

const NotFound = lazy(
    () => import("../pages/NotFound.jsx")
);


// ===============================
// PAGE LOADING COMPONENT
// ===============================

function PageLoader() {

    return (

        <div
            role="status"
            aria-live="polite"
            className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8"
        >

            <div className="rounded-full bg-orange-50 p-5">

                <LoaderCircle
                    size={36}
                    className="animate-spin text-orange-500"
                />

            </div>

            <p className="text-sm font-medium text-gray-600">

                Loading page...

            </p>

        </div>

    );

}


// ===============================
// SUSPENSE ROUTE BOUNDARY
// ===============================
import ErrorBoundary from "../components/common/ErrorBoundary.jsx";
function LazyPageOutlet() {

    const location = useLocation();

    return (

        <ErrorBoundary key={location.pathname}>

            <Suspense fallback={<PageLoader />}>

                <Outlet />

            </Suspense>

        </ErrorBoundary>

    );

}

// ===============================
// APPLICATION ROUTES
// ===============================

export default function AppRoutes() {

    return (

        <Routes>

            {/* =========================
                CUSTOMER WEBSITE
            ========================= */}

            <Route element={<CustomerLayout />}>

                <Route element={<LazyPageOutlet />}>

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

            </Route>


            {/* =========================
                AUTHENTICATION ROUTES
            ========================= */}

            <Route element={<PublicRoute />}>

                <Route element={<AuthLayout />}>

                    <Route element={<LazyPageOutlet />}>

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

            </Route>


            {/* =========================
                PROTECTED ADMIN ROUTES
            ========================= */}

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

                    <Route element={<LazyPageOutlet />}>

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
                            element={<AdminPayments />}
                        />

                        <Route
                            path="*"
                            element={<NotFound />}
                        />

                    </Route>

                </Route>

            </Route>


            {/* =========================
                GLOBAL NOT FOUND
            ========================= */}

            <Route element={<LazyPageOutlet />}>

                <Route
                    path="*"
                    element={<NotFound />}
                />

            </Route>

        </Routes>

    );

}