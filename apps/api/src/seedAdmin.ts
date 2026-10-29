import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { loadConfig } from "./config.ts";
import { seedAdmin } from "./application/seedAdmin.ts";
import { createPrismaClient } from "./infrastructure/prisma/client.ts";
import { createFindUserByEmail } from "./infrastructure/prisma/userRepository.ts";

config({
  path: fileURLToPath(new URL("../../../.env", import.meta.url)),
  quiet: true,
});

const email = process.env["SEED_ADMIN_EMAIL"];
const password = process.env["SEED_ADMIN_PASSWORD"];

if (!email || !password) {
  const missing = [
    !email && "SEED_ADMIN_EMAIL",
    !password && "SEED_ADMIN_PASSWORD",
  ].filter((name): name is string => Boolean(name));
  console.error(
    `Missing required environment variable(s): ${missing.join(", ")}`,
  );
  process.exit(1);
}

const appConfig = loadConfig(process.env);
const prisma = createPrismaClient(appConfig.databaseUrl);

const result = await seedAdmin(
  {
    hasAnyAdmin: async () =>
      (await prisma.user.count({ where: { role: "ADMIN" } })) > 0,
    findUserByEmail: createFindUserByEmail(prisma),
    createUser: async (user) => {
      await prisma.user.create({ data: { ...user, role: "ADMIN" } });
    },
  },
  email,
  password,
);

const messages: Record<typeof result, string> = {
  created: `Created the first Admin user (${email}).`,
  "skipped-admin-exists": "Skipped: an Admin user already exists.",
  "skipped-existing-email": `Skipped: a user with email ${email} already exists.`,
};
console.log(messages[result]);

await prisma.$disconnect();
