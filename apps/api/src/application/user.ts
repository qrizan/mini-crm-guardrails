export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: "ADMIN" | "MANAGER" | "SALES";
}

export type PublicUser = Omit<UserRecord, "passwordHash">;

export type FindUserByEmail = (email: string) => Promise<UserRecord | null>;
export type FindUserById = (id: string) => Promise<UserRecord | null>;

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  role: UserRecord["role"];
}

export type CreateUser = (input: CreateUserInput) => Promise<UserRecord>;
export type ListAllUsers = () => Promise<UserRecord[]>;
export type UpdateUserRole = (
  id: string,
  role: UserRecord["role"],
) => Promise<UserRecord>;

export function toPublicUser(user: UserRecord): PublicUser {
  return { id: user.id, email: user.email, role: user.role };
}
