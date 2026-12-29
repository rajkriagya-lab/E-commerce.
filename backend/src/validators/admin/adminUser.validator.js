import { z } from "zod";
export const adminUserUpdateSchema = z.object({ name: z.string().trim().min(2).max(100).optional(), status: z.enum(["ACTIVE", "SUSPENDED", "DELETED"]).optional() }).strict();
