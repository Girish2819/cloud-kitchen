import {
    useState,
    useEffect,
    useCallback,
    useRef,
} from "react";

import { CartContext } from "./cart-context.js";
import { useAuth } from "../hooks/useAuth.js";
import { getToken } from "../utils/storage.js";

import * as cartService from "../services/cart.service.js";

const EMPTY_CART = {
    id: null,
    user_id: null,
    items: [],
    totals: {
        unique_items: 0,
        total_quantity: 0,
        original_subtotal: "0.00",
        total_discount: "0.00",
        subtotal: "0.00",
        unavailable_items: 0,
    },
    can_checkout: false,
};

// Reset cart state when the authenticated customer changes.

export function CartProvider({ children }) {

    const {
        user,
        isCustomer,
        loading,
    } = useAuth();

    const sessionKey = loading
        ? "loading"
        : isCustomer
            ? `customer-${user.id}`
            : "guest";

    return (
        <CartStateProvider key={sessionKey}>
            {children}
        </CartStateProvider>
    );
}

// Internal cart state provider.

function CartStateProvider({ children }) {

    const {
        user,
        isCustomer,
        loading: authLoading,
    } = useAuth();

    const userId = isCustomer ? user?.id : null;

    const [cart, setCart] = useState(EMPTY_CART);
    const [cartOwner, setCartOwner] = useState(null);

    const [loading, setLoading] = useState(
        Boolean(userId && !authLoading)
    );

    const [updating, setUpdating] = useState(false);
    const [error, setError] = useState("");

    const mutationRef = useRef(null);
    const requestRef = useRef(0);

    // Fetch the latest cart from the backend.

    const refreshCart = useCallback(async () => {

        if (!userId || authLoading) {
            return EMPTY_CART;
        }

        const token = getToken();

        if (!token) {
            return EMPTY_CART;
        }

        // Prevent stale requests during mutations.

        if (mutationRef.current) {
            return;
        }

        const requestId = ++requestRef.current;

        setLoading(true);
        setError("");

        try {

            const data = await cartService.getCart();

            if (
                requestId === requestRef.current &&
                token === getToken()
            ) {
                setCart(data);
                setCartOwner(userId);
            }

            return data;

        } catch (err) {

            if (
                requestId === requestRef.current &&
                token === getToken()
            ) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load your cart."
                );
            }

            throw err;

        } finally {

            if (
                requestId === requestRef.current &&
                token === getToken()
            ) {
                setLoading(false);
            }

        }

    }, [userId, authLoading]);

    // Synchronize cart with the authenticated customer.

    useEffect(() => {

        let active = true;

        if (userId && !authLoading) {

            const initializeCart = async () => {

                if (!active) return;

                try {
                    await refreshCart();
                } catch {
                    // Error is already stored in context.
                }

            };

            initializeCart();

        }

        return () => {

            active = false;

            requestRef.current += 1;
            mutationRef.current = null;

        };

    }, [userId, authLoading, refreshCart]);

    // Shared handler for cart mutations.

    const runMutation = useCallback(async (operation) => {

        if (!userId || authLoading) {

            throw new Error(
                "Please log in as a customer."
            );

        }

        const token = getToken();

        if (!token) {

            throw new Error(
                "Your session has expired."
            );

        }

        if (mutationRef.current) {

            throw new Error(
                "A cart update is already in progress."
            );

        }

        const operationId = Symbol("cart-operation");

        mutationRef.current = operationId;

        // Invalidate previous cart fetch requests.

        requestRef.current += 1;

        setLoading(false);
        setUpdating(true);
        setError("");

        try {

            const data = await operation();

            if (
                mutationRef.current === operationId &&
                token === getToken()
            ) {
                setCart(data);
                setCartOwner(userId);
            }

            return data;

        } catch (err) {

            if (
                mutationRef.current === operationId &&
                token === getToken()
            ) {

                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to update your cart."
                );

            }

            throw err;

        } finally {

            if (mutationRef.current === operationId) {

                mutationRef.current = null;

                setUpdating(false);

            }

        }

    }, [userId, authLoading]);

    // Add food item.

    const addItem = useCallback(
        (menuItemId, quantity = 1) => {

            return runMutation(() =>
                cartService.addCartItem(
                    menuItemId,
                    quantity
                )
            );

        },
        [runMutation]
    );

    // Update item quantity.

    const updateQuantity = useCallback(
        (cartItemId, quantity) => {

            return runMutation(() =>
                cartService.updateCartItem(
                    cartItemId,
                    quantity
                )
            );

        },
        [runMutation]
    );

    // Remove individual cart item.

    const removeItem = useCallback(
        (cartItemId) => {

            return runMutation(() =>
                cartService.removeCartItem(cartItemId)
            );

        },
        [runMutation]
    );

    // Clear complete cart.

    const clearCart = useCallback(() => {

        return runMutation(() =>
            cartService.clearCart()
        );

    }, [runMutation]);

    // Never expose another customer's cart.

    const visibleCart =
        userId && cartOwner === userId
            ? cart
            : EMPTY_CART;

    const items = visibleCart.items || [];

    const totals =
        visibleCart.totals || EMPTY_CART.totals;

    const value = {
        cart: visibleCart,
        items,
        totals,

        cartCount: Number(
            totals.total_quantity || 0
        ),

        uniqueItems: Number(
            totals.unique_items || 0
        ),

        isEmpty: items.length === 0,

        canCheckout: Boolean(
            visibleCart.can_checkout
        ),

        loading,
        updating,
        error,

        refreshCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
    };

    return (
        <CartContext.Provider value={value}>
            {children}
        </CartContext.Provider>
    );
}