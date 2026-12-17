import {
    Navigate,
    Outlet,
    useLocation,
} from "react-router-dom";

import { useAuth } from "../hooks/useAuth.js";

import Loader
    from "../components/common/Loader.jsx";


export default function ProtectedRoute({
    allowedRoles = [],
}) {

    const {
        user,
        loading,
        sessionError,
        isAuthenticated,
    } = useAuth();

    const location = useLocation();


    if (loading) {

        return (
            <Loader
                fullScreen
                message="Verifying your session..."
            />
        );

    }


    if (sessionError) {

        return (
            <div className="p-10 text-center">

                <p>{sessionError}</p>

                <button
                    className="mt-4 text-primary"
                    onClick={() => window.location.reload()}
                >
                    Retry
                </button>

            </div>
        );

    }


    if (!isAuthenticated) {

        return (
            <Navigate
                to="/login"
                state={{ from: location }}
                replace
            />
        );

    }


    if (
        allowedRoles.length > 0 &&
        !allowedRoles.includes(user.role)
    ) {

        return (
            <Navigate
                to={
                    user.role === "admin"
                        ? "/admin/dashboard"
                        : "/"
                }
                replace
            />
        );

    }


    return <Outlet />;

}