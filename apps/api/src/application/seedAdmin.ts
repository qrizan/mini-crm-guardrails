import { hashPassword } from "../domain/password.ts";
import type { FindUserByEmail } from "./user.js";

export interface SeedAdminDeps {
  hasAnyAdmin: () => Promise<boolean>;
  findUserByEmail: FindUserByEmail;
  createUser: (user: { email: string; passwordHash: string }) => Promise<void>;
}

export type SeedAdminResult =
  "created" | "skipped-admin-exists" | "skipped-existing-email";

/**
 * Creates the first Admin account (docs/specs/0001-auth.md: "No
 * self-registration"). A no-op, not an error, when there's nothing to
 * do: an Admin already exists, or the email is already taken by
 * someone else.
 */
export async function seedAdmin(
  deps: SeedAdminDeps,
  email: string,
  password: string,
): Promise<SeedAdminResult> {
  if (await deps.hasAnyAdmin()) {
    return "skipped-admin-exists";
  }

  if (await deps.findUserByEmail(email)) {
    return "skipped-existing-email";
  }

  const passwordHash = await hashPassword(password);
  await deps.createUser({ email, passwordHash });
  return "created";
}
