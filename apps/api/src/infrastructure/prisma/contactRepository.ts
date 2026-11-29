import type {
  ContactRecord,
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
import type { Contact, PrismaClient } from "./generated/client.js";

/**
 * `deletedAt` is an infrastructure-level filter, not a domain field — strip
 * it so it never leaks into an API response (see docs/specs/0012-delete.md).
 */
function toContactRecord(contact: Contact): ContactRecord {
  return {
    id: contact.id,
    name: contact.name,
    email: contact.email,
    phone: contact.phone,
    title: contact.title,
    notes: contact.notes,
    companyId: contact.companyId,
    ownerId: contact.ownerId,
    createdAt: contact.createdAt,
    updatedAt: contact.updatedAt,
  };
}

export function createCreateContact(prisma: PrismaClient): CreateContact {
  return async (input) =>
    toContactRecord(await prisma.contact.create({ data: input }));
}

export function createFindContactById(prisma: PrismaClient): FindContactById {
  return async (id) => {
    const contact = await prisma.contact.findFirst({
      where: { id, deletedAt: null },
    });
    return contact ? toContactRecord(contact) : null;
  };
}

export function createListAllContacts(prisma: PrismaClient): ListAllContacts {
  return async () =>
    (await prisma.contact.findMany({ where: { deletedAt: null } })).map(
      toContactRecord,
    );
}

export function createListContactsByOwner(
  prisma: PrismaClient,
): ListContactsByOwner {
  return async (ownerId) =>
    (
      await prisma.contact.findMany({ where: { ownerId, deletedAt: null } })
    ).map(toContactRecord);
}

export function createListContactsByCompany(
  prisma: PrismaClient,
): ListContactsByCompany {
  return async (companyId) =>
    (
      await prisma.contact.findMany({ where: { companyId, deletedAt: null } })
    ).map(toContactRecord);
}

export function createListContactsByCompanyAndOwner(
  prisma: PrismaClient,
): ListContactsByCompanyAndOwner {
  return async (companyId, ownerId) =>
    (
      await prisma.contact.findMany({
        where: { companyId, ownerId, deletedAt: null },
      })
    ).map(toContactRecord);
}

export function createUpdateContact(prisma: PrismaClient): UpdateContact {
  return async (id, patch) =>
    toContactRecord(
      await prisma.contact.update({ where: { id }, data: patch }),
    );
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
