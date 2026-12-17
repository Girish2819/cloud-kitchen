const TIME_ZONE = "Asia/Kolkata";

const isValidDate = (date) => {
    return !Number.isNaN(date.getTime());
};

export const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (!isValidDate(date)) return "—";

    return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: TIME_ZONE,
    }).format(date);
};

export const formatTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (!isValidDate(date)) return "—";

    return new Intl.DateTimeFormat("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: TIME_ZONE,
    }).format(date);
};

export const formatDateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (!isValidDate(date)) return "—";

    return `${formatDate(value)}, ${formatTime(value)}`;
};

export default formatDateTime;