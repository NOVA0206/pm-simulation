// Usage: npm run hash-password   (type the password when asked, so it stays out of shell history)
import crypto from "node:crypto";
import readline from "node:readline/promises";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const password = await rl.question("Admin password: ");
rl.close();
if (password.length < 10) {
  console.error("Use at least 10 characters.");
  process.exit(1);
}
const salt = crypto.randomBytes(16);
console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt.toString("hex")}:${crypto.scryptSync(password, salt, 64).toString("hex")}`);
