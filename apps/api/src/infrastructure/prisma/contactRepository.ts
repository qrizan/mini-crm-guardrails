import type {
  CreateContact,
  FindContactById,
  ListAllContacts,
  ListContactsByCompany,
  ListContactsByCompanyAndOwner,
  ListContactsByOwner,
  UpdateContact,
} from "../../application/contact.js";
import type { PrismaClient } from "./generated/client.js";

export function createCreateContact(prisma: PrismaClient): CreateContact {
  return (input) => prisma.contact.create({ data: input });
}

export function createFindContactById(prisma: PrismaClient): FindContactById {
  return (id) => prisma.contact.findUnique({ where: { id } });
}

export function createListAllContacts(prisma: PrismaClient): ListAllContacts {
  return () => prisma.contact.findMany();
}

export function createListContactsByOwner(
  prisma: PrismaClient,
): ListContactsByOwner {
  return (ownerId) => prisma.contact.findMany({ where: { ownerId } });
}

export function createListContactsByCompany(
  prisma: PrismaClient,
): ListContactsByCompany {
  return (companyId) => prisma.contact.findMany({ where: { companyId } });
}

export function createListContactsByCompanyAndOwner(
  prisma: PrismaClient,
): ListContactsByCompanyAndOwner {
  return (companyId, ownerId) =>
    prisma.contact.findMany({ where: { companyId, ownerId } });
}

export function createUpdateContact(prisma: PrismaClient): UpdateContact {
  return (id, patch) => prisma.contact.update({ where: { id }, data: patch });
}
