export interface Company {
  id: string;
  name: string;
  website: string | null;
  notes: string | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}
