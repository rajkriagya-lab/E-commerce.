import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../generated/prisma/index.js";
import { PrismaNeon } from "@prisma/adapter-neon";

const { DATABASE_URL, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!DATABASE_URL || !ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error("Set DATABASE_URL, ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD before creating the admin account.");
    process.exit(1);
}
if (Buffer.byteLength(ADMIN_PASSWORD, "utf8") < 8 || Buffer.byteLength(ADMIN_PASSWORD, "utf8") > 72) {
    console.error("ADMIN_PASSWORD must be between 8 and 72 bytes.");
    process.exit(1);
}

const adapter = new PrismaNeon({ connectionString: DATABASE_URL });
const prisma = new PrismaClient({ adapter });

try {
    const email = ADMIN_EMAIL.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) throw new Error("That email already belongs to an account. No role was changed.");
    const password = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await prisma.user.create({
        data: {
            name: ADMIN_NAME.trim(),
            email,
            password,
            role: "ADMIN",
        },
    });
    console.log(`Admin account created for ${email}.`);
} catch (error) {
    console.error("Admin account creation failed:", error.message);
    process.exitCode = 1;
} finally {
    await prisma.$disconnect();
}
