import pool from "../config/db.js";

import * as orderModel from "../models/order.model.js";
import * as orderItemModel from "../models/orderItem.model.js";
import * as paymentModel from "../models/payment.model.js";
import * as historyModel from "../models/orderStatusHistory.model.js";
import * as cartModel from "../models/cart.model.js";

import AppError from "../utils/AppError.js";
import generateOrderNumber from "../utils/generateOrderNumber.js";
import calculateOrderTotals from "../utils/calculateOrderTotals.js";


// Allowed order status transitions
const STATUS_TRANSITIONS = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["preparing", "cancelled"],
    preparing: ["ready"],
    ready: ["out_for_delivery"],
    out_for_delivery: ["delivered"],
    delivered: [],
    cancelled: [],
};


// Reusable database transaction
const withTransaction = async (callback) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const result = await callback(client);

        await client.query("COMMIT");

        return result;

    } catch (error) {
        await client.query("ROLLBACK");

        throw error;

    } finally {
        client.release();
    }
};


// Retrieve complete order details
const buildOrderDetails = async (
    order,
    client = pool
) => {
    const items = await orderItemModel.findOrderItems(
        order.id,
        client
    );

    const payments =
        await paymentModel.findPaymentsByOrderId(
            order.id,
            client
        );

    const statusHistory =
        await historyModel.findOrderStatusHistory(
            order.id,
            client
        );

    return {
        ...order,
        items,
        payments,
        status_history: statusHistory,
    };
};


// Place customer order
export const placeOrder = async (
    userId,
    {
        addressId,
        paymentMethod = "cod",
        customerNote,
    }
) => {
    // Online payments will be enabled later
    if (paymentMethod !== "cod") {
        throw new AppError(
            "Only Cash on Delivery is currently supported",
            400
        );
    }

    return cartModel.withCartTransaction(
        userId,
        async (client) => {

            // 1. Validate delivery address ownership
            const addressResult = await client.query(
                `
                SELECT *
                FROM addresses
                WHERE id = $1
                AND user_id = $2
                FOR SHARE
                `,
                [addressId, userId]
            );

            const address = addressResult.rows[0];

            if (!address) {
                throw new AppError(
                    "Delivery address not found",
                    404
                );
            }


            // 2. Find customer cart
            const cart =
                await cartModel.findCartByUserId(
                    userId,
                    client
                );

            if (!cart) {
                throw new AppError(
                    "Cart is empty",
                    400
                );
            }


            // 3. Lock menu items and cart items
            const itemsResult = await client.query(
                `
                SELECT
                    ci.id,
                    ci.menu_item_id,
                    ci.quantity,

                    m.name,
                    m.price,
                    m.discount_price,
                    m.is_available,

                    c.is_active AS category_is_active,

                    COALESCE(
                        m.discount_price,
                        m.price
                    ) AS selling_price

                FROM cart_items ci

                JOIN menu_items m
                    ON ci.menu_item_id = m.id

                JOIN categories c
                    ON m.category_id = c.id

                WHERE ci.cart_id = $1

                ORDER BY m.id ASC

                FOR SHARE OF ci, m, c
                `,
                [cart.id]
            );

            const items = itemsResult.rows;

            if (items.length === 0) {
                throw new AppError(
                    "Cart is empty",
                    400
                );
            }


            // 4. Verify item availability
            const unavailableItems = items.filter(
                (item) =>
                    !item.is_available ||
                    !item.category_is_active
            );

            if (unavailableItems.length > 0) {
                const names = unavailableItems
                    .map((item) => item.name)
                    .join(", ");

                throw new AppError(
                    `Unavailable items: ${names}`,
                    409
                );
            }


            // 5. Calculate order totals
            const totals =
                calculateOrderTotals(items);


            // 6. Create delivery address snapshot
            const deliveryAddress = {
                full_name: address.full_name,
                phone: address.phone,
                address_line1: address.address_line1,
                address_line2: address.address_line2,
                landmark: address.landmark,
                city: address.city,
                state: address.state,
                pincode: address.pincode,
                label: address.label,
            };


            // 7. Create order
            const order = await orderModel.createOrder(
                {
                    orderNumber: generateOrderNumber(),

                    userId,
                    addressId: address.id,
                    deliveryAddress,

                    subtotal: totals.subtotal,

                    deliveryFee:
                        totals.delivery_fee,

                    taxAmount:
                        totals.tax_amount,

                    discountAmount:
                        totals.discount_amount,

                    totalAmount:
                        totals.total_amount,

                    customerNote,
                },
                client
            );


            // 8. Create order item snapshots
            await orderItemModel.createOrderItems(
                order.id,
                items,
                client
            );


            // 9. Create pending payment record
            await paymentModel.createPayment(
                {
                    orderId: order.id,
                    paymentMethod,
                    amount: totals.total_amount,
                },
                client
            );


            // 10. Record initial order status
            await historyModel.createStatusHistory(
                {
                    orderId: order.id,
                    changedBy: userId,
                    oldStatus: null,
                    newStatus: "pending",
                    note: "Order placed successfully",
                },
                client
            );


            // 11. Clear shopping cart
            await client.query(
                `
                DELETE FROM cart_items
                WHERE cart_id = $1
                `,
                [cart.id]
            );

            await cartModel.touchCart(
                cart.id,
                client
            );


            // 12. Return complete order details
            return buildOrderDetails(
                order,
                client
            );
        }
    );
};


// Get customer order history
export const getCustomerOrders = async (
    userId,
    filters = {}
) => {
    return orderModel.findCustomerOrders(
        userId,
        filters
    );
};


// Get specific customer order
export const getCustomerOrderById = async (
    id,
    userId
) => {
    const order =
        await orderModel.findOrderByUserId(
            id,
            userId
        );

    if (!order) {
        throw new AppError(
            "Order not found",
            404
        );
    }

    return buildOrderDetails(order);
};


// Get all orders for admin
export const getAdminOrders = async (
    filters = {}
) => {
    return orderModel.findAllOrders(filters);
};


// Get specific order for admin
export const getAdminOrderById = async (id) => {
    const order =
        await orderModel.findOrderById(id);

    if (!order) {
        throw new AppError(
            "Order not found",
            404
        );
    }

    return buildOrderDetails(order);
};


// Cancel customer order
export const cancelCustomerOrder = async (
    id,
    userId,
    reason
) => {
    return withTransaction(async (client) => {

        const order =
            await orderModel.lockOrderById(
                id,
                client
            );

        if (
            !order ||
            String(order.user_id) !== String(userId)
        ) {
            throw new AppError(
                "Order not found",
                404
            );
        }

        if (
            !["pending", "confirmed"]
                .includes(order.status)
        ) {
            throw new AppError(
                "Order cannot be cancelled at this stage",
                409
            );
        }

        const cancellationReason =
            reason || "Cancelled by customer";

        const updatedOrder =
            await orderModel.updateOrderStatus(
                id,
                "cancelled",
                cancellationReason,
                client
            );

        await paymentModel.failPendingPayments(
            id,
            cancellationReason,
            client
        );

        await historyModel.createStatusHistory(
            {
                orderId: id,
                changedBy: userId,
                oldStatus: order.status,
                newStatus: "cancelled",
                note: cancellationReason,
            },
            client
        );

        return buildOrderDetails(
            updatedOrder,
            client
        );
    });
};


// Admin updates order status
export const updateOrderStatus = async (
    id,
    adminId,
    newStatus,
    note
) => {
    return withTransaction(async (client) => {

        const order =
            await orderModel.lockOrderById(
                id,
                client
            );

        if (!order) {
            throw new AppError(
                "Order not found",
                404
            );
        }

        const allowedStatuses =
            STATUS_TRANSITIONS[order.status] || [];

        if (!allowedStatuses.includes(newStatus)) {
            throw new AppError(
                `Cannot change order status from ${order.status} to ${newStatus}`,
                409
            );
        }

        const cancellationReason =
            newStatus === "cancelled"
                ? note || "Cancelled by admin"
                : null;

        const updatedOrder =
            await orderModel.updateOrderStatus(
                id,
                newStatus,
                cancellationReason,
                client
            );

        if (newStatus === "cancelled") {
            await paymentModel.failPendingPayments(
                id,
                cancellationReason,
                client
            );
        }

        await historyModel.createStatusHistory(
            {
                orderId: id,
                changedBy: adminId,
                oldStatus: order.status,
                newStatus,
                note:
                    cancellationReason ||
                    note ||
                    `Order status changed to ${newStatus}`,
            },
            client
        );

        return buildOrderDetails(
            updatedOrder,
            client
        );
    });
};