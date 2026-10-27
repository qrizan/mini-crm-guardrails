import type { FindUserByEmail } from "../../application/authenticate.js";
import type { PrismaClient } from "./generated/client.js";

export function createFindUserByEmail(prisma: PrismaClient): FindUserByEmail {
  return (email) => prisma.user.findUnique({ where: { email } });
}
