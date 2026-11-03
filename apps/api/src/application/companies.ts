import type {
  CompanyRecord,
  CreateCompany,
  CreateCompanyInput,
  FindCompanyById,
  ListAllCompanies,
  ListCompaniesByOwner,
  UpdateCompany,
  UpdateCompanyInput,
} from "./company.ts";
import type { PublicUser } from "./user.ts";

export async function createCompanyForUser(
  createCompany: CreateCompany,
  currentUser: PublicUser,
  input: Omit<CreateCompanyInput, "ownerId">,
): Promise<CompanyRecord> {
  return createCompany({ ...input, ownerId: currentUser.id });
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
  currentUser: PublicUser,
  id: string,
  patch: UpdateCompanyInput,
): Promise<CompanyRecord | null> {
  const existing = await getCompanyForUser(findCompanyById, currentUser, id);
  if (!existing) {
    return null;
  }
  return updateCompany(id, patch);
}
