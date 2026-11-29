import type { CreateAuditLogEntry } from "./auditLogEntry.ts";
import { getContactForUser } from "./contacts.ts";
import type {
  CreateDeal,
  CreateDealInput,
  DealRecord,
  DealStage,
  DeleteDeal,
  FindDealById,
  ListAllDeals,
  ListDealsByContact,
  ListDealsByContactAndOwner,
  ListDealsByOwner,
  UpdateDeal,
  UpdateDealInput,
} from "./deal.ts";
import type { FindContactById } from "./contact.ts";
import type { PublicUser } from "./user.ts";

function closedAtForStage(stage: DealStage): Date | null {
  return stage === "OPEN" ? null : new Date();
}

/**
 * Returns the created deal, or `null` if `contactId` does not resolve to
 * a contact visible to the current user — see docs/specs/0004-deals.md,
 * Access control: that case is a 404, not a 403.
 */
export async function createDealForUser(
  findContactById: FindContactById,
  createDeal: CreateDeal,
  createAuditLogEntry: CreateAuditLogEntry,
  currentUser: PublicUser,
  input: Omit<CreateDealInput, "ownerId" | "closedAt">,
): Promise<DealRecord | null> {
  const contact = await getContactForUser(
    findContactById,
    currentUser,
    input.contactId,
  );
  if (!contact) {
    return null;
  }
  const stage = input.stage ?? "OPEN";
  const deal = await createDeal({
    ...input,
    stage,
    ownerId: currentUser.id,
    closedAt: closedAtForStage(stage),
  });
  await createAuditLogEntry({
    actorId: currentUser.id,
    action: "CREATE",
    entityType: "DEAL",
    entityId: deal.id,
  });
  return deal;
}

/**
 * Returns the deal, or `null` both when it doesn't exist and when a
 * sales rep requests another owner's deal — see docs/specs/0004-deals.md,
 * Access control.
 */
export async function getDealForUser(
  findDealById: FindDealById,
  currentUser: PublicUser,
  id: string,
): Promise<DealRecord | null> {
  const deal = await findDealById(id);
  if (!deal) {
    return null;
  }
  if (currentUser.role === "SALES" && deal.ownerId !== currentUser.id) {
    return null;
  }
  return deal;
}

export async function listDealsForUser(
  listAllDeals: ListAllDeals,
  listDealsByOwner: ListDealsByOwner,
  listDealsByContact: ListDealsByContact,
  listDealsByContactAndOwner: ListDealsByContactAndOwner,
  currentUser: PublicUser,
  contactId: string | undefined,
): Promise<DealRecord[]> {
  if (currentUser.role === "MANAGER") {
    return contactId ? listDealsByContact(contactId) : listAllDeals();
  }
  return contactId
    ? listDealsByContactAndOwner(contactId, currentUser.id)
    : listDealsByOwner(currentUser.id);
}

/**
 * `stage` transitions derive `closedAt` automatically — see
 * docs/specs/0004-deals.md, Stage transitions. `closedAt` is never
 * read from the caller's patch.
 */
export async function updateDealForUser(
  findDealById: FindDealById,
  updateDeal: UpdateDeal,
  createAuditLogEntry: CreateAuditLogEntry,
  currentUser: PublicUser,
  id: string,
  patch: Omit<UpdateDealInput, "closedAt">,
): Promise<DealRecord | null> {
  const existing = await getDealForUser(findDealById, currentUser, id);
  if (!existing) {
    return null;
  }

  const fullPatch: UpdateDealInput = { ...patch };
  if (patch.stage && patch.stage !== existing.stage) {
    fullPatch.closedAt = closedAtForStage(patch.stage);
  }

  const deal = await updateDeal(id, fullPatch);
  await createAuditLogEntry({
    actorId: currentUser.id,
    action: "UPDATE",
    entityType: "DEAL",
    entityId: deal.id,
  });
  return deal;
}

export type DeleteDealForUserResult =
  { status: "ok" } | { status: "not-found" };

export async function deleteDealForUser(
  findDealById: FindDealById,
  deleteDeal: DeleteDeal,
  createAuditLogEntry: CreateAuditLogEntry,
  currentUser: PublicUser,
  id: string,
): Promise<DeleteDealForUserResult> {
  const existing = await getDealForUser(findDealById, currentUser, id);
  if (!existing) {
    return { status: "not-found" };
  }
  await deleteDeal(id);
  await createAuditLogEntry({
    actorId: currentUser.id,
    action: "DELETE",
    entityType: "DEAL",
    entityId: id,
  });
  return { status: "ok" };
}
