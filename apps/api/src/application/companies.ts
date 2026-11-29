import type { CreateAuditLogEntry } from "./auditLogEntry.ts";
import type { HasActiveContactsForCompany } from "./contact.ts";
import type {
  CompanyRecord,
  CreateCompany,
  CreateCompanyInput,
  DeleteCompany,
  FindCompanyById,
  ListAllCompanies,
  ListCompaniesByOwner,
  UpdateCompany,
  UpdateCompanyInput,
} from "./company.ts";
import type { PublicUser } from "./user.ts";

export async function createCompanyForUser(
  createCompany: CreateCompany,
  createAuditLogEntry: CreateAuditLogEntry,
  currentUser: PublicUser,
  input: Omit<CreateCompanyInput, "ownerId">,
): Promise<CompanyRecord> {
  const company = await createCompany({ ...input, ownerId: currentUser.id });
  await createAuditLogEntry({
    actorId: currentUser.id,
    action: "CREATE",
    entityType: "COMPANY",
    entityId: company.id,
  });
  return company;
}

/**
 * Returns the company, or `null` both when it doesn't exist and when a
 * sales rep requests another owner's company — see docs/specs/0002-companies.md,
 * Access control: existence of another rep's company is not revealed.
 */
export async function getCompanyForUser(
  findCompanyById: FindCompanyById,
  currentUser: PublicUser,
  id: string,
): Promise<CompanyRecord | null> {
  const company = await findCompanyById(id);
  if (!company) {
    return null;
  }
  if (currentUser.role === "SALES" && company.ownerId !== currentUser.id) {
    return null;
  }
  return company;
}

export async function listCompaniesForUser(
  listAllCompanies: ListAllCompanies,
  listCompaniesByOwner: ListCompaniesByOwner,
  currentUser: PublicUser,
): Promise<CompanyRecord[]> {
  return currentUser.role === "MANAGER"
    ? listAllCompanies()
    : listCompaniesByOwner(currentUser.id);
}

export async function updateCompanyForUser(
  findCompanyById: FindCompanyById,
  updateCompany: UpdateCompany,
  createAuditLogEntry: CreateAuditLogEntry,
  currentUser: PublicUser,
  id: string,
  patch: UpdateCompanyInput,
): Promise<CompanyRecord | null> {
  const existing = await getCompanyForUser(findCompanyById, currentUser, id);
  if (!existing) {
    return null;
  }
  const company = await updateCompany(id, patch);
  await createAuditLogEntry({
    actorId: currentUser.id,
    action: "UPDATE",
    entityType: "COMPANY",
    entityId: company.id,
  });
  return company;
}

export type DeleteCompanyForUserResult =
  | { status: "ok" }
  | { status: "not-found" }
  | { status: "has-active-contacts" };

/**
 * Rejects with `has-active-contacts` rather than cascading — see
 * docs/specs/0012-delete.md, Blocking delete when active children exist.
 */
export async function deleteCompanyForUser(
  findCompanyById: FindCompanyById,
  hasActiveContactsForCompany: HasActiveContactsForCompany,
  deleteCompany: DeleteCompany,
  createAuditLogEntry: CreateAuditLogEntry,
  currentUser: PublicUser,
  id: string,
): Promise<DeleteCompanyForUserResult> {
  const existing = await getCompanyForUser(findCompanyById, currentUser, id);
  if (!existing) {
    return { status: "not-found" };
  }
  if (await hasActiveContactsForCompany(id)) {
    return { status: "has-active-contacts" };
  }
  await deleteCompany(id);
  await createAuditLogEntry({
    actorId: currentUser.id,
    action: "DELETE",
    entityType: "COMPANY",
    entityId: id,
  });
  return { status: "ok" };
}
