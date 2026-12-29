import { z } from "zod";
export const updateUserSchema = z.object({ name: z.string().trim().min(2).max(100).optional(), phone: z.string().trim().max(30).nullable().optional(), avatar: z.string().url().nullable().optional() }).strict();
