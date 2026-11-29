export interface Deal {
  id: string;
  title: string;
  value: number;
  stage: "OPEN" | "WON" | "LOST";
  contactId: string;
  ownerId: string;
  notes: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
