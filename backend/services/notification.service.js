import prisma from "../db.js";

export const createNotification = async ({ userId, type, title, message, data }) => prisma.notification.create({ data: { userId, type, title, message, ...(data === undefined ? {} : { data }) } });
export const createNotifications = async (entries) => entries.length ? prisma.notification.createMany({ data: entries }) : { count: 0 };