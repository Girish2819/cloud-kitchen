import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";


const BASE_URL = "http://localhost:5000/api";

const REQUEST_TIMEOUT = 20000;

const REQUESTS_PER_ENDPOINT = 20;

const CONCURRENCY = 5;

const TOKEN = process.env.TEST_TOKEN;


if (!TOKEN) {
    console.error("TEST_TOKEN is required");
    process.exit(1);
}


// API endpoints to benchmark
const endpoints = [

    {
        name: "Server Health",
        path: "/health",
        authenticated: false,
    },

    {
        name: "Database Health",
        path: "/health/db",
        authenticated: false,
    },

    {
        name: "Menu",
        path: "/menu",
        authenticated: false,
    },

    {
        name: "Menu Search",
        path: "/menu?search=biryani",
        authenticated: false,
    },

    {
        name: "Categories",
        path: "/categories",
        authenticated: false,
    },

    {
        name: "Customer Profile",
        path: "/auth/me",
        authenticated: true,
    },

    {
        name: "Customer Cart",
        path: "/cart",
        authenticated: true,
    },

    {
        name: "Customer Addresses",
        path: "/addresses",
        authenticated: true,
    },

    {
        name: "Customer Orders",
        path: "/orders",
        authenticated: true,
    },

    {
        name: "Customer Payments",
        path: "/payments",
        authenticated: true,
    },

];


// Calculate latency percentile
function percentile(values, percentage) {

    if (values.length === 0) {
        return null;
    }

    const sorted = [...values].sort(
        (a, b) => a - b
    );

    const index = Math.max(
        0,
        Math.ceil(
            (percentage / 100) * sorted.length
        ) - 1
    );

    return sorted[index];

}


// Execute a single API request
async function executeRequest(endpoint) {

    const startTime = performance.now();

    let status = null;

    try {

        const headers = {
            Accept: "application/json",
        };

        if (endpoint.authenticated) {
            headers.Authorization = `Bearer ${TOKEN}`;
        }

        const response = await fetch(
            `${BASE_URL}${endpoint.path}`,
            {
                method: "GET",
                headers,
                signal: AbortSignal.timeout(
                    REQUEST_TIMEOUT
                ),
            }
        );

        status = response.status;

        const body = await response.json();

        const duration =
            performance.now() - startTime;

        return {
            success:
                response.ok &&
                body.success === true,

            status,
            duration,
        };

    } catch (error) {

        return {
            success: false,
            status,
            duration:
                performance.now() - startTime,
            error: error.name,
        };

    }

}


// Benchmark a single endpoint
async function benchmarkEndpoint(endpoint) {

    const results = [];

    const startTime = performance.now();

    let nextRequest = 0;


    // Concurrent workers
    async function worker() {

        while (nextRequest < REQUESTS_PER_ENDPOINT) {

            nextRequest++;

            const result =
                await executeRequest(endpoint);

            results.push(result);

        }

    }


    await Promise.all(

        Array.from(
            { length: CONCURRENCY },
            () => worker()
        )

    );


    const totalDuration =
        performance.now() - startTime;

    const successful = results.filter(
        (result) => result.success
    );

    const failed = results.filter(
        (result) => !result.success
    );

    const durations = successful.map(
        (result) => result.duration
    );

    const average = durations.length
        ? durations.reduce(
            (sum, value) => sum + value,
            0
        ) / durations.length
        : null;


    const statusCodes = {};

    for (const result of results) {

        const key = result.status ?? "NETWORK_ERROR";

        statusCodes[key] =
            (statusCodes[key] || 0) + 1;

    }


    const format = (value) =>
        value === null
            ? "N/A"
            : Number(value.toFixed(2));


    return {

        endpoint: endpoint.name,

        requests: results.length,

        passed: successful.length,

        failed: failed.length,

        averageMs: format(average),

        minMs: format(
            durations.length
                ? Math.min(...durations)
                : null
        ),

        maxMs: format(
            durations.length
                ? Math.max(...durations)
                : null
        ),

        p50Ms: format(
            percentile(durations, 50)
        ),

        p95Ms: format(
            percentile(durations, 95)
        ),

        p99Ms: format(
            percentile(durations, 99)
        ),

        requestsPerSecond: format(
            results.length /
            (totalDuration / 1000)
        ),

        statusCodes,

    };

}


// Run performance tests
async function runTests() {

    console.log("\n=== API PERFORMANCE TESTS ===\n");

    console.log(
        `Requests per endpoint: ${REQUESTS_PER_ENDPOINT}`
    );

    console.log(
        `Concurrency: ${CONCURRENCY}`
    );

    console.log(
        `Total benchmark requests: ${
            endpoints.length * REQUESTS_PER_ENDPOINT
        }\n`
    );


    const summaries = [];

    const startTime = performance.now();


    for (const endpoint of endpoints) {

        console.log(
            `Testing: ${endpoint.name}`
        );

        const summary =
            await benchmarkEndpoint(endpoint);

        summaries.push(summary);

        console.log(
            `Passed: ${summary.passed}, ` +
            `Failed: ${summary.failed}, ` +
            `Average: ${summary.averageMs} ms`
        );

        console.log(
            "HTTP statuses:",
            summary.statusCodes
        );

    }


    console.log("\n=== PERFORMANCE SUMMARY ===\n");

    console.table(
        summaries.map(
            ({ statusCodes, ...summary }) =>
                summary
        )
    );


    const totalRequests = summaries.reduce(
        (sum, item) => sum + item.requests,
        0
    );

    const totalPassed = summaries.reduce(
        (sum, item) => sum + item.passed,
        0
    );

    const totalFailed = summaries.reduce(
        (sum, item) => sum + item.failed,
        0
    );

    const duration =
        performance.now() - startTime;


    console.log("\n=== OVERALL RESULTS ===\n");

    console.table({

        totalRequests,

        totalPassed,

        totalFailed,

        successRate:
            `${(
                (totalPassed / totalRequests) * 100
            ).toFixed(2)}%`,

        totalDurationMs:
            Number(duration.toFixed(2)),

        requestsPerSecond:
            Number(
                (
                    totalRequests /
                    (duration / 1000)
                ).toFixed(2)
            ),

    });


    assert.equal(
        totalRequests,
        endpoints.length * REQUESTS_PER_ENDPOINT
    );

    assert.equal(
        totalFailed,
        0,
        "Some API requests failed"
    );


    console.log(
        "\nPASS: All API performance requests succeeded.\n"
    );

}


try {

    await runTests();

} catch (error) {

    console.error(
        "Performance test failed:",
        error.message
    );

    process.exitCode = 1;

}