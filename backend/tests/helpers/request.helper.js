import request from "supertest";

import "../config/setup.js";

import app from "../../src/app.js";


// Unauthenticated API client
export function api() {

    return request(app);

}


// Authenticated API client
export function authenticatedApi(token) {

    const client = request(app);

    const authorization = `Bearer ${token}`;

    return {

        get(path) {

            return client
                .get(path)
                .set("Authorization", authorization);

        },

        post(path) {

            return client
                .post(path)
                .set("Authorization", authorization);

        },

        patch(path) {

            return client
                .patch(path)
                .set("Authorization", authorization);

        },

        put(path) {

            return client
                .put(path)
                .set("Authorization", authorization);

        },

        delete(path) {

            return client
                .delete(path)
                .set("Authorization", authorization);

        },

    };

}