// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

import { AuthContext } from "../src/context/auth-context.js";
import ProtectedRoute from "../src/routes/ProtectedRoute.jsx";

afterEach(cleanup);

function LoginPage() {
    const { state } = useLocation();
    return <p>Sign in to continue to {state?.from?.pathname}</p>;
}

function renderDashboard(auth) {
    render(
        <AuthContext.Provider value={auth}>
            <MemoryRouter initialEntries={["/admin/dashboard"]}>
                <Routes>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/" element={<p>Customer home</p>} />
                    <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
                        <Route path="/admin/dashboard" element={<p>Admin dashboard</p>} />
                    </Route>
                </Routes>
            </MemoryRouter>
        </AuthContext.Provider>,
    );
}

describe("Admin route", () => {
    it("preserves the destination when a visitor needs to sign in", async () => {
        renderDashboard({ isAuthenticated: false });
        expect(await screen.findByText("Sign in to continue to /admin/dashboard")).toBeTruthy();
        expect(screen.queryByText("Admin dashboard")).toBeNull();
    });

    it("redirects a customer and keeps the admin content hidden", async () => {
        renderDashboard({ isAuthenticated: true, user: { role: "customer" } });
        expect(await screen.findByText("Customer home")).toBeTruthy();
        expect(screen.queryByText("Admin dashboard")).toBeNull();
    });

    it("renders the dashboard for an administrator", () => {
        renderDashboard({ isAuthenticated: true, user: { role: "admin" } });
        expect(screen.getByText("Admin dashboard")).toBeTruthy();
    });

    it("shows retry when session verification fails", () => {
        renderDashboard({ sessionError: "Session verification failed" });
        expect(screen.getByText("Session verification failed")).toBeTruthy();
        expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
        expect(screen.queryByText("Admin dashboard")).toBeNull();
    });
});
