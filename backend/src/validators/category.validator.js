import { z } from "zod";
export const categorySchema = z.object({ name: z.string().trim().min(2).max(100), slug: z.string().trim().min(2).max(120).optional(), parentId: z.string().nullable().optional(), isActive: z.boolean().optional() });
