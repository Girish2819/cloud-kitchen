// @vitest-environment jsdom
import { AxiosError } from "axios";
import { afterEach, expect, it, vi } from "vitest";
import api from "../src/config/api.js";

const tokenKey = "cloud_kitchen_token";

afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
});

it.each([
    { status: 401, refreshed: false, expectedToken: null },
    { status: 401, refreshed: true, expectedToken: "new-session" },
    { status: 403, refreshed: false, expectedToken: "original-session" },
])("guards session state on HTTP $status with refreshed=$refreshed", async ({
    status,
    refreshed,
    expectedToken,
}) => {
    localStorage.setItem(tokenKey, "original-session");
    const dispatch = vi.spyOn(window, "dispatchEvent");

    await expect(api.get("/auth/me", {
        adapter: async (config) => {
            expect(config.headers.get("Authorization")).toBe("Bearer original-session");
            if (refreshed) {
                localStorage.setItem(tokenKey, "new-session");
            }
            throw new AxiosError("Request rejected", undefined, config, undefined, { status });
        },
    })).rejects.toMatchObject({ response: { status } });

    expect(localStorage.getItem(tokenKey)).toBe(expectedToken);
    const authEvent = expect.objectContaining({ type: "auth:unauthorized" });
    if (expectedToken === null) {
        expect(dispatch).toHaveBeenCalledExactlyOnceWith(authEvent);
    } else {
        expect(dispatch).not.toHaveBeenCalledWith(authEvent);
    }
});
