import { z } from "zod";
export const paymentReferenceSchema = z.object({ reference: z.string().trim().min(1).max(200) });
