import type {
  CreateContact,
  DeleteContact,
  FindContactById,
  HasActiveContactsForCompany,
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
  return (id) => prisma.contact.findFirst({ where: { id, deletedAt: null } });
}

export function createListAllContacts(prisma: PrismaClient): ListAllContacts {
  return () => prisma.contact.findMany({ where: { deletedAt: null } });
}

export function createListContactsByOwner(
  prisma: PrismaClient,
): ListContactsByOwner {
  return (ownerId) =>
    prisma.contact.findMany({ where: { ownerId, deletedAt: null } });
}

export function createListContactsByCompany(
  prisma: PrismaClient,
): ListContactsByCompany {
  return (companyId) =>
    prisma.contact.findMany({ where: { companyId, deletedAt: null } });
}

export function createListContactsByCompanyAndOwner(
  prisma: PrismaClient,
): ListContactsByCompanyAndOwner {
  return (companyId, ownerId) =>
    prisma.contact.findMany({
      where: { companyId, ownerId, deletedAt: null },
    });
}

export function createUpdateContact(prisma: PrismaClient): UpdateContact {
  return (id, patch) => prisma.contact.update({ where: { id }, data: patch });
}

export function createDeleteContact(prisma: PrismaClient): DeleteContact {
  return async (id) => {
    await prisma.contact.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  };
}

export function createHasActiveContactsForCompany(
  prisma: PrismaClient,
): HasActiveContactsForCompany {
  return async (companyId) =>
    (await prisma.contact.count({ where: { companyId, deletedAt: null } })) > 0;
}
