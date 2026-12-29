import { z } from "zod";
export const createOrderSchema = z.object({ addressId: z.string().min(1), paymentMethod: z.enum(["COD", "ESEWA", "KHALTI"]), couponCode: z.string().trim().max(80).optional() });
