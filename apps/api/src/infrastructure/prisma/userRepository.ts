import type { FindUserByEmail, FindUserById } from "../../application/user.js";
import type { PrismaClient } from "./generated/client.js";

export function createFindUserByEmail(prisma: PrismaClient): FindUserByEmail {
  return (email) => prisma.user.findUnique({ where: { email } });
}

export function createFindUserById(prisma: PrismaClient): FindUserById {
  return (id) => prisma.user.findUnique({ where: { id } });
}
