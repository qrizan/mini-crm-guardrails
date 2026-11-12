import type {
  CreateUser,
  FindUserByEmail,
  FindUserById,
  ListAllUsers,
  UpdateUserRole,
} from "../../application/user.js";
import type { PrismaClient } from "./generated/client.js";

export function createCreateUser(prisma: PrismaClient): CreateUser {
  return (input) => prisma.user.create({ data: input });
}

export function createFindUserByEmail(prisma: PrismaClient): FindUserByEmail {
  return (email) => prisma.user.findUnique({ where: { email } });
}

export function createFindUserById(prisma: PrismaClient): FindUserById {
  return (id) => prisma.user.findUnique({ where: { id } });
}

export function createListAllUsers(prisma: PrismaClient): ListAllUsers {
  return () => prisma.user.findMany();
}

export function createUpdateUserRole(prisma: PrismaClient): UpdateUserRole {
  return (id, role) => prisma.user.update({ where: { id }, data: { role } });
}
