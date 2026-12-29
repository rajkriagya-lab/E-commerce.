import { randomUUID } from "node:crypto";

export const generateOrderNumber = () => `ORD-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 6).toUpperCase()}`;
export default generateOrderNumber;
