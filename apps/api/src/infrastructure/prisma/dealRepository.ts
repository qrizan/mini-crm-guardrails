import type {
  CreateDeal,
  DealRecord,
  DeleteDeal,
  FindDealById,
  HasActiveDealsForContact,
  ListAllDeals,
  ListDealsByContact,
  ListDealsByContactAndOwner,
  ListDealsByOwner,
  UpdateDeal,
} from "../../application/deal.js";
import type { Deal, PrismaClient } from "./generated/client.js";

/**
 * Prisma represents a `Decimal` column as a `Decimal.js` instance, not a
 * plain number — convert at this boundary so the application layer only
 * ever sees plain JS values (see docs/specs/0004-deals.md, Data model).
 */
function toDealRecord(deal: Deal): DealRecord {
  return { ...deal, value: Number(deal.value) };
}

export function createCreateDeal(prisma: PrismaClient): CreateDeal {
  return async (input) =>
    toDealRecord(await prisma.deal.create({ data: input }));
}

export function createFindDealById(prisma: PrismaClient): FindDealById {
  return async (id) => {
    const deal = await prisma.deal.findFirst({
      where: { id, deletedAt: null },
    });
    return deal ? toDealRecord(deal) : null;
  };
}

export function createListAllDeals(prisma: PrismaClient): ListAllDeals {
  return async () =>
    (await prisma.deal.findMany({ where: { deletedAt: null } })).map(
      toDealRecord,
    );
}

export function createListDealsByOwner(prisma: PrismaClient): ListDealsByOwner {
  return async (ownerId) =>
    (await prisma.deal.findMany({ where: { ownerId, deletedAt: null } })).map(
      toDealRecord,
    );
}

export function createListDealsByContact(
  prisma: PrismaClient,
): ListDealsByContact {
  return async (contactId) =>
    (await prisma.deal.findMany({ where: { contactId, deletedAt: null } })).map(
      toDealRecord,
    );
}

export function createListDealsByContactAndOwner(
  prisma: PrismaClient,
): ListDealsByContactAndOwner {
  return async (contactId, ownerId) =>
    (
      await prisma.deal.findMany({
        where: { contactId, ownerId, deletedAt: null },
      })
    ).map(toDealRecord);
}

export function createUpdateDeal(prisma: PrismaClient): UpdateDeal {
  return async (id, patch) =>
    toDealRecord(await prisma.deal.update({ where: { id }, data: patch }));
}

export function createDeleteDeal(prisma: PrismaClient): DeleteDeal {
  return async (id) => {
    await prisma.deal.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  };
}

export function createHasActiveDealsForContact(
  prisma: PrismaClient,
): HasActiveDealsForContact {
  return async (contactId) =>
    (await prisma.deal.count({ where: { contactId, deletedAt: null } })) > 0;
}
