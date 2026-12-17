import { useState } from "react";

import {
    Link,
    useNavigate,
} from "react-router-dom";

import {
    User,
    Mail,
    Phone,
    Lock,
    Eye,
    EyeOff,
} from "lucide-react";

import toast from "react-hot-toast";

import { useAuth } from "../../hooks/useAuth.js";

import Input from "../../components/common/Input.jsx";

import Button from "../../components/common/Button.jsx";


export default function Register() {

    const { register } = useAuth();

    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
    });

    const [errors, setErrors] = useState({});

    const [submitting, setSubmitting] =
        useState(false);

    const [showPassword, setShowPassword] =
        useState(false);


    const handleChange = (event) => {

        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: "",
            general: "",
        }));

    };


    const validateForm = () => {

        const newErrors = {};

        if (
            form.name.trim().length < 2 ||
            form.name.trim().length > 100
        ) {
            newErrors.name =
                "Name must contain 2 to 100 characters";
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            newErrors.email =
                "Enter a valid email address";
        }

        if (
            form.phone &&
            !/^[6-9]\d{9}$/.test(form.phone.trim())
        ) {
            newErrors.phone =
                "Enter a valid 10-digit Indian mobile number";
        }

        if (
            form.password.length < 8 ||
            new TextEncoder().encode(form.password).length > 72
        ) {
            newErrors.password =
                "Password must be at least 8 characters and at most 72 bytes";
        } else if (
            !/[A-Z]/.test(form.password) ||
            !/[a-z]/.test(form.password) ||
            !/\d/.test(form.password)
        ) {
            newErrors.password =
                "Include uppercase, lowercase and a number";
        }

        if (form.password !== form.confirmPassword) {
            newErrors.confirmPassword =
                "Passwords do not match";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;

    };


    const handleSubmit = async (event) => {

        event.preventDefault();

        if (submitting || !validateForm()) return;

        setSubmitting(true);

        try {

            const payload = {
                name: form.name.trim(),
                email: form.email.trim().toLowerCase(),
                password: form.password,
            };

            if (form.phone.trim()) {
                payload.phone = form.phone.trim();
            }

            await register(payload);

            toast.success("Account created successfully!");

            navigate("/", {
                replace: true,
            });

        } catch (err) {

            const response = err.response?.data;

            if (Array.isArray(response?.errors)) {

                const fieldErrors = {};

                response.errors.forEach((item) => {
                    fieldErrors[item.field] =
                        item.message || item.msg;
                });

                setErrors(fieldErrors);

            } else {

                setErrors({
                    general:
                        response?.message ||
                        "Registration failed. Please try again.",
                });

            }

            toast.error(
                response?.message || "Registration failed"
            );

        } finally {

            setSubmitting(false);

        }

    };


    return (
        <div>

            <h1 className="text-3xl font-bold text-gray-900">
                Create an account
            </h1>

            <p className="mt-2 text-gray-500">
                Join Cloud Kitchen and order your favourite meals.
            </p>

            <form
                onSubmit={handleSubmit}
                className="mt-7 space-y-4"
            >

                {errors.general && (
                    <div
                        role="alert"
                        className="rounded-xl bg-red-50 p-4 text-sm text-red-600"
                    >
                        {errors.general}
                    </div>
                )}

                <Input
                    label="Full name"
                    name="name"
                    icon={User}
                    placeholder="Enter your full name"
                    value={form.name}
                    onChange={handleChange}
                    error={errors.name}
                    autoComplete="name"
                    maxLength={100}
                    required
                />

                <Input
                    label="Email address"
                    name="email"
                    type="email"
                    icon={Mail}
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={handleChange}
                    error={errors.email}
                    autoComplete="email"
                    maxLength={255}
                    required
                />

                <Input
                    label="Mobile number (optional)"
                    name="phone"
                    type="tel"
                    icon={Phone}
                    placeholder="10-digit mobile number"
                    value={form.phone}
                    onChange={handleChange}
                    error={errors.phone}
                    autoComplete="tel-national"
                    maxLength={10}
                />

                <Input
                    label="Password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    icon={Lock}
                    placeholder="Create a strong password"
                    value={form.password}
                    onChange={handleChange}
                    error={errors.password}
                    autoComplete="new-password"
                    required
                />

                <Input
                    label="Confirm password"
                    name="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    icon={Lock}
                    placeholder="Re-enter your password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    error={errors.confirmPassword}
                    autoComplete="new-password"
                    required
                />

                <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="flex items-center gap-2 text-sm text-gray-500 hover:text-primary"
                >
                    {showPassword ? (
                        <EyeOff size={16} />
                    ) : (
                        <Eye size={16} />
                    )}

                    {showPassword
                        ? "Hide passwords"
                        : "Show passwords"}
                </button>

                <p className="text-xs text-gray-500">
                    Use at least 8 characters, including uppercase,
                    lowercase and a number.
                </p>

                <Button
                    type="submit"
                    loading={submitting}
                    className="w-full"
                >
                    {submitting
                        ? "Creating account..."
                        : "Create account"}
                </Button>

            </form>

            <p className="mt-6 text-center text-sm text-gray-500">

                Already have an account?{" "}

                <Link
                    to="/login"
                    className="font-semibold text-primary"
                >
                    Sign in
                </Link>

            </p>

        </div>
    );
}