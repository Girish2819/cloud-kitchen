import axios from "axios";

const api = axios.create({
    baseURL:
        import.meta.env.VITE_API_BASE_URL ||
        "http://localhost:5000/api",

    timeout: 15000,

    headers: {
        "Content-Type": "application/json",
    },
});


// Request interceptor
api.interceptors.request.use(
    (config) => {

        const token = localStorage.getItem(
            "cloud_kitchen_token"
        );

        if (token) {
            config.headers.Authorization =
                `Bearer ${token}`;
        }

        return config;
    },

    (error) => Promise.reject(error)
);


// Response interceptor
api.interceptors.response.use(
    (response) => response,

    (error) => {

        const status = error.response?.status;

        const requestToken =
            error.config?.headers?.Authorization;

        const currentToken = localStorage.getItem(
            "cloud_kitchen_token"
        );

        if (
            status === 401 &&
            currentToken &&
            requestToken === `Bearer ${currentToken}`
        ) {
            localStorage.removeItem(
                "cloud_kitchen_token"
            );

            window.dispatchEvent(
                new Event("auth:unauthorized")
            );
        }

        return Promise.reject(error);
    }
);

export default api;
