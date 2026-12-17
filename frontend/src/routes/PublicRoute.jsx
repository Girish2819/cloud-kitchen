import {
    Navigate,
    Outlet,
} from "react-router-dom";

import { useAuth } from "../hooks/useAuth.js";

import Loader
    from "../components/common/Loader.jsx";


export default function PublicRoute() {

    const {
        user,
        loading,
        isAuthenticated,
    } = useAuth();


    if (loading) {

        return <Loader fullScreen />;

    }


    if (isAuthenticated) {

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