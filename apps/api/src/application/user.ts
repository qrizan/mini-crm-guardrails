export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: "ADMIN" | "MANAGER" | "SALES";
}

export type PublicUser = Omit<UserRecord, "passwordHash">;

export type FindUserByEmail = (email: string) => Promise<UserRecord | null>;
export type FindUserById = (id: string) => Promise<UserRecord | null>;

export function toPublicUser(user: UserRecord): PublicUser {
  return { id: user.id, email: user.email, role: user.role };
}
