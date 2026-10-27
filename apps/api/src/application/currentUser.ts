import { toPublicUser, type FindUserById, type PublicUser } from "./user.js";

/**
 * Resolves the session's user id to a public user, or `null` if the
 * session no longer resolves to one (e.g. the User was deleted).
 */
export async function resolveCurrentUser(
  findUserById: FindUserById,
  userId: string,
): Promise<PublicUser | null> {
  const user = await findUserById(userId);
  return user ? toPublicUser(user) : null;
}
