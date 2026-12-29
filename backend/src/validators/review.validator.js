import { z } from "zod";
export const reviewSchema = z.object({ productId: z.string().min(1), rating: z.coerce.number().int().min(1).max(5), title: z.string().trim().max(160).optional(), comment: z.string().trim().max(3000).optional() });
