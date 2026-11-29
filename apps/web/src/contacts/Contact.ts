export interface Contact {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  title: string | null;
  notes: string | null;
  companyId: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}
