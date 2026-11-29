export interface CompanyRecord {
  id: string;
  name: string;
  website: string | null;
  notes: string | null;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCompanyInput {
  name: string;
  website?: string | null;
  notes?: string | null;
  ownerId: string;
}

export interface UpdateCompanyInput {
  name?: string;
  website?: string | null;
  notes?: string | null;
}

export type CreateCompany = (
  input: CreateCompanyInput,
) => Promise<CompanyRecord>;
export type FindCompanyById = (id: string) => Promise<CompanyRecord | null>;
export type ListCompaniesByOwner = (
  ownerId: string,
) => Promise<CompanyRecord[]>;
export type ListAllCompanies = () => Promise<CompanyRecord[]>;
export type UpdateCompany = (
  id: string,
  patch: UpdateCompanyInput,
) => Promise<CompanyRecord>;
export type DeleteCompany = (id: string) => Promise<void>;
