// scrypt hashes in a "scrypt:salt:hash" form. No "$" characters, which env loaders try to expand.
import crypto from "crypto";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.trim().split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = crypto.scryptSync(password, Buffer.from(salt, "hex"), 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}
