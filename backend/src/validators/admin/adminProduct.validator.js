import { z } from "zod";
export const productDecisionSchema = z.object({ reason: z.string().trim().max(1000).optional(), featured: z.boolean().optional() });
