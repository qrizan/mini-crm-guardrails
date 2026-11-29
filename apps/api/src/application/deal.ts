export type DealStage = "OPEN" | "WON" | "LOST";

export interface DealRecord {
  id: string;
  title: string;
  value: number;
  stage: DealStage;
  contactId: string;
  ownerId: string;
  notes: string | null;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateDealInput {
  title: string;
  value: number;
  stage?: DealStage;
  contactId: string;
  ownerId: string;
  notes?: string | null;
  closedAt?: Date | null;
}

export interface UpdateDealInput {
  title?: string;
  value?: number;
  stage?: DealStage;
  notes?: string | null;
  closedAt?: Date | null;
}

export type CreateDeal = (input: CreateDealInput) => Promise<DealRecord>;
export type FindDealById = (id: string) => Promise<DealRecord | null>;
export type ListDealsByOwner = (ownerId: string) => Promise<DealRecord[]>;
export type ListAllDeals = () => Promise<DealRecord[]>;
export type ListDealsByContact = (contactId: string) => Promise<DealRecord[]>;
export type ListDealsByContactAndOwner = (
  contactId: string,
  ownerId: string,
) => Promise<DealRecord[]>;
export type UpdateDeal = (
  id: string,
  patch: UpdateDealInput,
) => Promise<DealRecord>;
export type DeleteDeal = (id: string) => Promise<void>;
export type HasActiveDealsForContact = (contactId: string) => Promise<boolean>;
