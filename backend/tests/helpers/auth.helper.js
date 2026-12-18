import assert from "node:assert/strict";

import bcrypt from "bcryptjs";

import request from "supertest";

import {
    pool,
    assertTestDatabase,
} from "../config/database.js";

import app from "../../src/app.js";


// Create a test user directly in PostgreSQL
export async function createTestUser(
    fixture,
    role = "customer"
) {

    assert.ok(
        ["customer", "admin"].includes(role),
        "Invalid fixture user role"
    );

    const passwordHash = await bcrypt.hash(
        fixture.password,
        12
    );

    const client = await pool.connect();

    try {

        await assertTestDatabase(client);

        const result = await client.query(
            `
            INSERT INTO users (
                name,
                email,
                phone,
                password_hash,
                role,
                is_active
            )
            VALUES ($1, $2, $3, $4, $5, TRUE)

            RETURNING
                id,
                name,
                email,
                phone,
                role,
                is_active
            `,
            [
                fixture.name,
                fixture.email,
                fixture.phone,
                passwordHash,
                role,
            ]
        );

        return result.rows[0];

    } finally {

        client.release();

    }

}


// Login using the actual authentication API
export async function loginTestUser(fixture) {

    const response = await request(app)

        .post("/api/auth/login")

        .send({
            email: fixture.email,
            password: fixture.password,
        })

        .expect(200);


    assert.equal(
        response.body.success,
        true
    );


    const token = response.body.data.token;


    assert.equal(
        typeof token,
        "string"
    );


    assert.ok(
        token.length > 0
    );


    return token;

}


// Generate authorization headers
export function authHeader(token) {

    return {
        Authorization: `Bearer ${token}`,
    };

}