import { hashPassword } from "../domain/password.ts";
import type { CreateAuditLogEntry } from "./auditLogEntry.ts";
import {
  toPublicUser,
  type CreateUser,
  type FindUserByEmail,
  type FindUserById,
  type ListAllUsers,
  type PublicUser,
  type UpdateUserRole,
  type UserRecord,
} from "./user.ts";

export interface CreateUserByAdminInput {
  email: string;
  password: string;
  role: UserRecord["role"];
}

export type CreateUserByAdminResult =
  { status: "ok"; user: PublicUser } | { status: "email-taken" };

export async function createUserByAdmin(
  findUserByEmail: FindUserByEmail,
  createUser: CreateUser,
  createAuditLogEntry: CreateAuditLogEntry,
  currentUser: PublicUser,
  input: CreateUserByAdminInput,
): Promise<CreateUserByAdminResult> {
  if (await findUserByEmail(input.email)) {
    return { status: "email-taken" };
  }

  const passwordHash = await hashPassword(input.password);
  const user = await createUser({
    email: input.email,
    passwordHash,
    role: input.role,
  });
  await createAuditLogEntry({
    actorId: currentUser.id,
    action: "CREATE",
    entityType: "USER",
    entityId: user.id,
  });
  return { status: "ok", user: toPublicUser(user) };
}

export async function getUser(
  findUserById: FindUserById,
  id: string,
): Promise<PublicUser | null> {
  const user = await findUserById(id);
  return user ? toPublicUser(user) : null;
}

export async function listUsers(
  listAllUsers: ListAllUsers,
): Promise<PublicUser[]> {
  const users = await listAllUsers();
  return users.map(toPublicUser);
}

export type UpdateUserRoleByAdminResult =
  | { status: "ok"; user: PublicUser }
  | { status: "not-found" }
  | { status: "self" };

/**
 * `self` short-circuits before any lookup: an Admin cannot change their
 * own role through this endpoint, the guard rail against locking
 * themselves out of user management (docs/specs/0006-user-management.md).
 */
export async function updateUserRoleByAdmin(
  findUserById: FindUserById,
  updateUserRole: UpdateUserRole,
  createAuditLogEntry: CreateAuditLogEntry,
  currentUser: PublicUser,
  id: string,
  role: UserRecord["role"],
): Promise<UpdateUserRoleByAdminResult> {
  if (id === currentUser.id) {
    return { status: "self" };
  }

  const existing = await findUserById(id);
  if (!existing) {
    return { status: "not-found" };
  }

  if (existing.role === role) {
    return { status: "ok", user: toPublicUser(existing) };
  }

  const updated = await updateUserRole(id, role);
  await createAuditLogEntry({
    actorId: currentUser.id,
    action: "UPDATE",
    entityType: "USER",
    entityId: updated.id,
  });
  return { status: "ok", user: toPublicUser(updated) };
}
