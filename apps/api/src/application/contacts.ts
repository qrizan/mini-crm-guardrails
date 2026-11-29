import type { CreateAuditLogEntry } from "./auditLogEntry.ts";
import { getCompanyForUser } from "./companies.ts";
import type {
  ContactRecord,
  CreateContact,
  CreateContactInput,
  DeleteContact,
  FindContactById,
  ListAllContacts,
  ListContactsByCompany,
  ListContactsByCompanyAndOwner,
  ListContactsByOwner,
  UpdateContact,
  UpdateContactInput,
} from "./contact.ts";
import type { FindCompanyById } from "./company.ts";
import type { HasActiveDealsForContact } from "./deal.ts";
import type { PublicUser } from "./user.ts";

/**
 * Returns the created contact, or `null` if `companyId` does not resolve to
 * a company visible to the current user — see docs/specs/0003-contacts.md,
 * Access control: that case is a 404, not a 403.
 */
export async function createContactForUser(
  findCompanyById: FindCompanyById,
  createContact: CreateContact,
  createAuditLogEntry: CreateAuditLogEntry,
  currentUser: PublicUser,
  input: Omit<CreateContactInput, "ownerId">,
): Promise<ContactRecord | null> {
  const company = await getCompanyForUser(
    findCompanyById,
    currentUser,
    input.companyId,
  );
  if (!company) {
    return null;
  }
  const contact = await createContact({ ...input, ownerId: currentUser.id });
  await createAuditLogEntry({
    actorId: currentUser.id,
    action: "CREATE",
    entityType: "CONTACT",
    entityId: contact.id,
  });
  return contact;
}

/**
 * Returns the contact, or `null` both when it doesn't exist and when a
 * sales rep requests another owner's contact — see
 * docs/specs/0003-contacts.md, Access control.
 */
export async function getContactForUser(
  findContactById: FindContactById,
  currentUser: PublicUser,
  id: string,
): Promise<ContactRecord | null> {
  const contact = await findContactById(id);
  if (!contact) {
    return null;
  }
  if (currentUser.role === "SALES" && contact.ownerId !== currentUser.id) {
    return null;
  }
  return contact;
}

export async function listContactsForUser(
  listAllContacts: ListAllContacts,
  listContactsByOwner: ListContactsByOwner,
  listContactsByCompany: ListContactsByCompany,
  listContactsByCompanyAndOwner: ListContactsByCompanyAndOwner,
  currentUser: PublicUser,
  companyId: string | undefined,
): Promise<ContactRecord[]> {
  if (currentUser.role === "MANAGER") {
    return companyId ? listContactsByCompany(companyId) : listAllContacts();
  }
  return companyId
    ? listContactsByCompanyAndOwner(companyId, currentUser.id)
    : listContactsByOwner(currentUser.id);
}

export async function updateContactForUser(
  findContactById: FindContactById,
  updateContact: UpdateContact,
  createAuditLogEntry: CreateAuditLogEntry,
  currentUser: PublicUser,
  id: string,
  patch: UpdateContactInput,
): Promise<ContactRecord | null> {
  const existing = await getContactForUser(findContactById, currentUser, id);
  if (!existing) {
    return null;
  }
  const contact = await updateContact(id, patch);
  await createAuditLogEntry({
    actorId: currentUser.id,
    action: "UPDATE",
    entityType: "CONTACT",
    entityId: contact.id,
  });
  return contact;
}

export type DeleteContactForUserResult =
  { status: "ok" } | { status: "not-found" } | { status: "has-active-deals" };

/**
 * Rejects with `has-active-deals` rather than cascading — see
 * docs/specs/0012-delete.md, Blocking delete when active children exist.
 */
export async function deleteContactForUser(
  findContactById: FindContactById,
  hasActiveDealsForContact: HasActiveDealsForContact,
  deleteContact: DeleteContact,
  createAuditLogEntry: CreateAuditLogEntry,
  currentUser: PublicUser,
  id: string,
): Promise<DeleteContactForUserResult> {
  const existing = await getContactForUser(findContactById, currentUser, id);
  if (!existing) {
    return { status: "not-found" };
  }
  if (await hasActiveDealsForContact(id)) {
    return { status: "has-active-deals" };
  }
  await deleteContact(id);
  await createAuditLogEntry({
    actorId: currentUser.id,
    action: "DELETE",
    entityType: "CONTACT",
    entityId: id,
  });
  return { status: "ok" };
}
