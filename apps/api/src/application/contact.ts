export interface ContactRecord {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  title: string | null;
  notes: string | null;
  companyId: string;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateContactInput {
  name: string;
  email?: string | null;
  phone?: string | null;
  title?: string | null;
  notes?: string | null;
  companyId: string;
  ownerId: string;
}

export interface UpdateContactInput {
  name?: string;
  email?: string | null;
  phone?: string | null;
  title?: string | null;
  notes?: string | null;
}

export type CreateContact = (
  input: CreateContactInput,
) => Promise<ContactRecord>;
export type FindContactById = (id: string) => Promise<ContactRecord | null>;
export type ListContactsByOwner = (ownerId: string) => Promise<ContactRecord[]>;
export type ListAllContacts = () => Promise<ContactRecord[]>;
export type ListContactsByCompany = (
  companyId: string,
) => Promise<ContactRecord[]>;
export type ListContactsByCompanyAndOwner = (
  companyId: string,
  ownerId: string,
) => Promise<ContactRecord[]>;
export type UpdateContact = (
  id: string,
  patch: UpdateContactInput,
) => Promise<ContactRecord>;
export type DeleteContact = (id: string) => Promise<void>;
export type HasActiveContactsForCompany = (
  companyId: string,
) => Promise<boolean>;
