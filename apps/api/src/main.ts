import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { loadConfig } from "./config.ts";
import {
  createCreateCompany,
  createFindCompanyById,
  createListAllCompanies,
  createListCompaniesByOwner,
  createUpdateCompany,
} from "./infrastructure/prisma/companyRepository.ts";
import { createPrismaClient } from "./infrastructure/prisma/client.ts";
import {
  createFindUserByEmail,
  createFindUserById,
} from "./infrastructure/prisma/userRepository.ts";
import { buildApp } from "./http/app.ts";

config({
  path: fileURLToPath(new URL("../../../.env", import.meta.url)),
  quiet: true,
});

const appConfig = loadConfig(process.env);
const prisma = createPrismaClient(appConfig.databaseUrl);
const app = buildApp({
  sessionSecret: appConfig.sessionSecret,
  findUserByEmail: createFindUserByEmail(prisma),
  findUserById: createFindUserById(prisma),
  createCompany: createCreateCompany(prisma),
  findCompanyById: createFindCompanyById(prisma),
  listAllCompanies: createListAllCompanies(prisma),
  listCompaniesByOwner: createListCompaniesByOwner(prisma),
  updateCompany: createUpdateCompany(prisma),
});

try {
  const address = await app.listen({
    port: appConfig.port,
    host: appConfig.host,
  });
  app.log.info(`Listening on ${address}`);
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
