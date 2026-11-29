import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { loadConfig } from "./config.ts";
import {
  createCreateCompany,
  createDeleteCompany,
  createFindCompanyById,
  createListAllCompanies,
  createListCompaniesByOwner,
  createUpdateCompany,
} from "./infrastructure/prisma/companyRepository.ts";
import {
  createCreateContact,
  createDeleteContact,
  createFindContactById,
  createHasActiveContactsForCompany,
  createListAllContacts,
  createListContactsByCompany,
  createListContactsByCompanyAndOwner,
  createListContactsByOwner,
  createUpdateContact,
} from "./infrastructure/prisma/contactRepository.ts";
import {
  createCreateDeal,
  createDeleteDeal,
  createFindDealById,
  createHasActiveDealsForContact,
  createListAllDeals,
  createListDealsByContact,
  createListDealsByContactAndOwner,
  createListDealsByOwner,
  createUpdateDeal,
} from "./infrastructure/prisma/dealRepository.ts";
import {
  createCreateAuditLogEntry,
  createListAuditLogEntries,
} from "./infrastructure/prisma/auditLogEntryRepository.ts";
import { createPrismaClient } from "./infrastructure/prisma/client.ts";
import {
  createCreateUser,
  createFindUserByEmail,
  createFindUserById,
  createListAllUsers,
  createUpdateUserRole,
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
  createUser: createCreateUser(prisma),
  listAllUsers: createListAllUsers(prisma),
  updateUserRole: createUpdateUserRole(prisma),
  createCompany: createCreateCompany(prisma),
  findCompanyById: createFindCompanyById(prisma),
  listAllCompanies: createListAllCompanies(prisma),
  listCompaniesByOwner: createListCompaniesByOwner(prisma),
  updateCompany: createUpdateCompany(prisma),
  deleteCompany: createDeleteCompany(prisma),
  createContact: createCreateContact(prisma),
  findContactById: createFindContactById(prisma),
  listAllContacts: createListAllContacts(prisma),
  listContactsByOwner: createListContactsByOwner(prisma),
  listContactsByCompany: createListContactsByCompany(prisma),
  listContactsByCompanyAndOwner: createListContactsByCompanyAndOwner(prisma),
  updateContact: createUpdateContact(prisma),
  deleteContact: createDeleteContact(prisma),
  hasActiveContactsForCompany: createHasActiveContactsForCompany(prisma),
  createDeal: createCreateDeal(prisma),
  findDealById: createFindDealById(prisma),
  listAllDeals: createListAllDeals(prisma),
  listDealsByOwner: createListDealsByOwner(prisma),
  listDealsByContact: createListDealsByContact(prisma),
  listDealsByContactAndOwner: createListDealsByContactAndOwner(prisma),
  updateDeal: createUpdateDeal(prisma),
  deleteDeal: createDeleteDeal(prisma),
  hasActiveDealsForContact: createHasActiveDealsForContact(prisma),
  createAuditLogEntry: createCreateAuditLogEntry(prisma),
  listAuditLogEntries: createListAuditLogEntries(prisma),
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
