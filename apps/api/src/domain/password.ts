import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

const SALT_LENGTH = 16;
const KEY_LENGTH = 64;

/**
 * Hashes a password with scrypt (ADR-0004). Pure, no I/O: a random salt
 * and the derived key are returned together as `${salt}:${key}`, both hex.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const derivedKey = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  return `${salt.toString("hex")}:${derivedKey.toString("hex")}`;
}

/**
 * Verifies a password against a hash produced by `hashPassword`. Never
 * throws on a malformed `stored` value; it resolves to `false` instead,
 * since a stored hash a caller didn't produce itself is not a logic error.
 */
export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [saltHex, keyHex] = stored.split(":");
  if (!saltHex || !keyHex || !isHex(saltHex) || !isHex(keyHex)) {
    return false;
  }

  const salt = Buffer.from(saltHex, "hex");
  const storedKey = Buffer.from(keyHex, "hex");

  const derivedKey = (await scrypt(password, salt, storedKey.length)) as Buffer;

  return timingSafeEqual(derivedKey, storedKey);
}

function isHex(value: string): boolean {
  return /^[0-9a-f]+$/i.test(value);
}
