import {
    useState,
    useEffect,
    useCallback,
} from "react";

import { AuthContext } from "./auth-context.js";

import * as authService
    from "../services/auth.service.js";

import {
    getToken,
    setToken,
    removeToken,
} from "../utils/storage.js";


export function AuthProvider({ children }) {

    const [user, setUser] = useState(null);

    const [loading, setLoading] = useState(true);

    const [sessionError, setSessionError] =
        useState(null);


    // Logout
    const logout = useCallback(() => {

        removeToken();

        setUser(null);

        setSessionError(null);

    }, []);


    // Restore authenticated session
    useEffect(() => {

        let active = true;

        const initializeAuth = async () => {

            const token = getToken();

            if (!token) {

                setLoading(false);

                return;
            }

            try {

                const currentUser =
                    await authService.getMe();

                if (
                    active &&
                    getToken() === token
                ) {
                    setUser(currentUser);
                }

            } catch (error) {

                if (
                    active &&
                    getToken() === token
                ) {

                    const status =
                        error.response?.status;

                    if (
                        status === 401 ||
                        status === 403
                    ) {
                        removeToken();
                        setUser(null);
                    } else {
                        setSessionError(
                            "Unable to verify your session. Please refresh."
                        );
                    }

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };


        const handleUnauthorized = () => {

            logout();

        };


        window.addEventListener(
            "auth:unauthorized",
            handleUnauthorized
        );


        initializeAuth();


        return () => {

            active = false;

            window.removeEventListener(
                "auth:unauthorized",
                handleUnauthorized
            );

        };

    }, [logout]);


    // Login
    const login = async (credentials) => {

        const data =
            await authService.login(credentials);

        setToken(data.token);

        setUser(data.user);

        setSessionError(null);

        return data.user;

    };


    // Register
    const register = async (userData) => {

        const data =
            await authService.register(userData);

        setToken(data.token);

        setUser(data.user);

        setSessionError(null);

        return data.user;

    };


    const value = {

        user,

        loading,

        sessionError,

        login,

        register,

        logout,

        isAuthenticated: Boolean(user),

        isAdmin: user?.role === "admin",

        isCustomer: user?.role === "customer",

    };


    return (

        <AuthContext.Provider value={value}>

            {children}

        </AuthContext.Provider>

    );

}