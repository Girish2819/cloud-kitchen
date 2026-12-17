import { useState } from "react";

import {
    Link,
    useNavigate,
    useLocation,
} from "react-router-dom";

import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
} from "lucide-react";

import toast from "react-hot-toast";

import { useAuth } from "../../hooks/useAuth.js";

import Input from "../../components/common/Input.jsx";

import Button from "../../components/common/Button.jsx";


export default function Login() {

    const { login } = useAuth();

    const navigate = useNavigate();

    const location = useLocation();

    const [form, setForm] = useState({
        email: "",
        password: "",
    });

    const [showPassword, setShowPassword] =
        useState(false);

    const [submitting, setSubmitting] =
        useState(false);

    const [error, setError] = useState("");


    const handleChange = (event) => {

        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));

        setError("");

    };


    const handleSubmit = async (event) => {

        event.preventDefault();

        if (submitting) return;

        setError("");

        setSubmitting(true);

        try {

            const user = await login({
                email: form.email.trim().toLowerCase(),
                password: form.password,
            });

            toast.success(`Welcome back, ${user.name}!`);

            if (user.role === "admin") {

                navigate("/admin/dashboard", {
                    replace: true,
                });

            } else {

                const from = location.state?.from;

                const pathname = from?.pathname;

                const validReturnPath =
                    typeof pathname === "string" &&
                    pathname.startsWith("/") &&
                    !pathname.startsWith("//") &&
                    !pathname.startsWith("/admin") &&
                    !["/login", "/register"].includes(pathname);

                navigate(
                    validReturnPath
                        ? pathname + (from.search || "") + (from.hash || "")
                        : "/",
                    { replace: true }
                );

            }

        } catch (err) {

            const message =
                err.response?.data?.message ||
                "Unable to login. Please try again.";

            setError(message);

            toast.error(message);

        } finally {

            setSubmitting(false);

        }

    };


    return (
        <div>

            <h1 className="text-3xl font-bold text-gray-900">
                Welcome back!
            </h1>

            <p className="mt-2 text-gray-500">
                Sign in to continue to Cloud Kitchen.
            </p>

            <form
                onSubmit={handleSubmit}
                className="mt-8 space-y-5"
            >

                {error && (
                    <div
                        role="alert"
                        className="rounded-xl bg-red-50 p-4 text-sm text-red-600"
                    >
                        {error}
                    </div>
                )}

                <Input
                    label="Email address"
                    name="email"
                    type="email"
                    icon={Mail}
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
                    maxLength={255}
                    required
                />

                <div className="relative">

                    <Input
                        label="Password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        icon={Lock}
                        placeholder="Enter your password"
                        value={form.password}
                        onChange={handleChange}
                        autoComplete="current-password"
                        className="pr-12"
                        required
                    />

                    <button
                        type="button"
                        aria-label={
                            showPassword
                                ? "Hide password"
                                : "Show password"
                        }
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute bottom-3 right-4 text-gray-400 hover:text-gray-700"
                    >
                        {showPassword ? (
                            <EyeOff size={20} />
                        ) : (
                            <Eye size={20} />
                        )}
                    </button>

                </div>

                <Button
                    type="submit"
                    loading={submitting}
                    className="w-full"
                >
                    {submitting ? "Signing in..." : "Sign in"}

                    {!submitting && <ArrowRight size={18} />}
                </Button>

            </form>

            <p className="mt-8 text-center text-sm text-gray-500">

                Don't have an account?{" "}

                <Link
                    to="/register"
                    className="font-semibold text-primary hover:text-primary-dark"
                >
                    Create an account
                </Link>

            </p>

            <div className="mt-6 text-center">

                <Link
                    to="/"
                    className="text-sm text-gray-500 hover:text-primary"
                >
                    Continue as guest
                </Link>

            </div>

        </div>
    );
}