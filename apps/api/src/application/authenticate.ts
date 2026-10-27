import { verifyPassword } from "../domain/password.js";

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: "ADMIN" | "MANAGER" | "SALES";
}

export type PublicUser = Omit<UserRecord, "passwordHash">;

export type FindUserByEmail = (email: string) => Promise<UserRecord | null>;

/**
 * Not a real password hash, just a syntactically valid one (see
 * domain/password.ts's stored format). Used so a lookup miss still
 * takes about as long as a lookup hit — see docs/specs/0001-auth.md,
 * "still run scrypt against a dummy value".
 */
const DUMMY_PASSWORD_HASH = `${"0".repeat(32)}:${"0".repeat(128)}`;

/**
 * Looks up the user by email and verifies the password. Returns the
 * user without `passwordHash` on success, `null` otherwise — for an
 * unknown email and a wrong password alike, and in about the same time
 * either way (see docs/specs/0001-auth.md, POST /auth/login).
 */
export async function authenticate(
  findUserByEmail: FindUserByEmail,
  email: string,
  password: string,
): Promise<PublicUser | null> {
  const user = await findUserByEmail(email);
  const passwordMatches = await verifyPassword(
    password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );

  if (!user || !passwordMatches) {
    return null;
  }

  return { id: user.id, email: user.email, role: user.role };
}
