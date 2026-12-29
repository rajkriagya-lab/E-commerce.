import { z } from "zod";
export const sellerDecisionSchema = z.object({ reason: z.string().trim().max(1000).optional() });
