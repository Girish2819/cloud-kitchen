export default function requestLogger(req, res, next) {

    const startTime = process.hrtime.bigint();

    let logged = false;

    const writeLog = (aborted = false) => {

        if (logged) {
            return;
        }

        logged = true;

        const endTime = process.hrtime.bigint();

        const durationMs =
            Number(endTime - startTime) / 1e6;

        const statusCode = aborted
            ? null
            : res.statusCode;

        let level = "info";

        if (aborted) {
            level = "warn";
        } else if (statusCode >= 500) {
            level = "error";
        } else if (statusCode >= 400) {
            level = "warn";
        }

        const log = {

            timestamp: new Date().toISOString(),

            level,

            event: "http_request",

            requestId: req.requestId,

            method: req.method,

            path: req.originalUrl.split("?")[0],

            statusCode,

            durationMs: Number(durationMs.toFixed(2)),

            userId: req.user?.id ?? null,

            aborted,

        };

        const output = JSON.stringify(log);

        if (level === "error") {

            console.error(output);

        } else if (level === "warn") {

            console.warn(output);

        } else {

            console.log(output);

        }

    };

    res.once("finish", () => {

        writeLog();

    });

    res.once("close", () => {

        if (!res.writableFinished) {

            writeLog(true);

        }

    });

    next();

}