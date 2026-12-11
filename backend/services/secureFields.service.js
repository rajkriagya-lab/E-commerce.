import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
const getKey = () => {
  const value = process.env.PAYOUT_ENCRYPTION_KEY || "";
  if (!/^[a-fA-F0-9]{64}$/.test(value)) throw Object.assign(new Error("PAYOUT_ENCRYPTION_KEY must be a 32-byte hexadecimal key."), { status: 503 });
  return Buffer.from(value, "hex");
};
export const encryptBankAccount = (value) => {
  const iv = randomBytes(12); const cipher = createCipheriv("aes-256-gcm", getKey(), iv); const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `enc:v1:${iv.toString("hex")}:${cipher.getAuthTag().toString("hex")}:${encrypted.toString("hex")}`;
};
export const decryptBankAccount = (value) => {
  if (!value.startsWith("enc:v1:")) return value;
  const [, , ivHex, tagHex, cipherHex] = value.split(":"); const decipher = createDecipheriv("aes-256-gcm", getKey(), Buffer.from(ivHex, "hex")); decipher.setAuthTag(Buffer.from(tagHex, "hex")); return Buffer.concat([decipher.update(Buffer.from(cipherHex, "hex")), decipher.final()]).toString("utf8");
};
export const maskBankAccount = (value) => { const plain = decryptBankAccount(value); return plain.length > 4 ? `${"*".repeat(plain.length - 4)}${plain.slice(-4)}` : plain; };