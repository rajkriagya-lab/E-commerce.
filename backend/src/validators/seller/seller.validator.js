import { z } from "zod";
export const sellerProfileSchema = z.object({ storeName: z.string().trim().min(2).max(120).optional(), description: z.string().max(5000).optional(), phone: z.string().trim().max(30).optional() }).strict();
