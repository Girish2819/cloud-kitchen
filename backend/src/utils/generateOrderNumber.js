import { randomUUID } from "node:crypto";

const generateOrderNumber = () => {
    const date = new Date()
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, "");

    const uniqueId = randomUUID()
        .replace(/-/g, "")
        .toUpperCase();

    return `CK-${date}-${uniqueId}`;
};

export default generateOrderNumber;