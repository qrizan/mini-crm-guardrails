import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../config.js";
import { createPrismaClient } from "./client.js";
import {
  createCreateDeal,
  createDeleteDeal,
  createFindDealById,
  createHasActiveDealsForContact,
  createListAllDeals,
  createListDealsByContact,
  createListDealsByContactAndOwner,
  createListDealsByOwner,
  createUpdateDeal,
} from "./dealRepository.js";

const prisma = createPrismaClient(loadConfig(process.env).databaseUrl);
const createDeal = createCreateDeal(prisma);
const findDealById = createFindDealById(prisma);
const listAllDeals = createListAllDeals(prisma);
const listDealsByOwner = createListDealsByOwner(prisma);
const listDealsByContact = createListDealsByContact(prisma);
const listDealsByContactAndOwner = createListDealsByContactAndOwner(prisma);
const updateDeal = createUpdateDeal(prisma);
const deleteDeal = createDeleteDeal(prisma);
const hasActiveDealsForContact = createHasActiveDealsForContact(prisma);

afterAll(async () => {
  await prisma.$disconnect();
});

async function createOwner(role: "MANAGER" | "SALES" = "SALES") {
  return prisma.user.create({
    data: { email: `${randomUUID()}@example.com`, passwordHash: "hash", role },
  });
}

async function createContactFor(ownerId: string) {
  const company = await prisma.company.create({
    data: { name: `Company-${randomUUID()}`, ownerId },
  });
  return prisma.contact.create({
    data: { name: `Contact-${randomUUID()}`, companyId: company.id, ownerId },
  });
}

describe("createCreateDeal", () => {
  it("creates a deal owned by the given user, attached to the given contact", async () => {
    const owner = await createOwner();
    const contact = await createContactFor(owner.id);

    const deal = await createDeal({
      title: "Big Deal",
      value: 1500.5,
      contactId: contact.id,
      ownerId: owner.id,
    });

    expect(deal).toMatchObject({
      title: "Big Deal",
      value: 1500.5,
      stage: "OPEN",
      notes: null,
      closedAt: null,
      contactId: contact.id,
      ownerId: owner.id,
    });
    expect(typeof deal.value).toBe("number");
    expect(deal).not.toHaveProperty("deletedAt");
  });
});

describe("createFindDealById", () => {
  it("returns the deal when the id exists", async () => {
    const owner = await createOwner();
    const contact = await createContactFor(owner.id);
    const created = await createDeal({
      title: "Big Deal",
      value: 100,
      contactId: contact.id,
      ownerId: owner.id,
    });

    const found = await findDealById(created.id);

    expect(found).toMatchObject({ id: created.id, title: "Big Deal" });
  });

  it("returns null when the id does not exist", async () => {
    const found = await findDealById(randomUUID());

    expect(found).toBeNull();
  });
});

describe("createListAllDeals", () => {
  it("returns deals across owners", async () => {
    const ownerA = await createOwner();
    const ownerB = await createOwner();
    const contactA = await createContactFor(ownerA.id);
    const contactB = await createContactFor(ownerB.id);
    const a = await createDeal({
      title: `A-${randomUUID()}`,
      value: 100,
      contactId: contactA.id,
      ownerId: ownerA.id,
    });
    const b = await createDeal({
      title: `B-${randomUUID()}`,
      value: 200,
      contactId: contactB.id,
      ownerId: ownerB.id,
    });

    const all = await listAllDeals();

    expect(all.map((d) => d.id)).toEqual(expect.arrayContaining([a.id, b.id]));
  });
});

describe("createListDealsByOwner", () => {
  it("returns only the given owner's deals", async () => {
    const ownerA = await createOwner();
    const ownerB = await createOwner();
    const contactA = await createContactFor(ownerA.id);
    const contactB = await createContactFor(ownerB.id);
    const a = await createDeal({
      title: `A-${randomUUID()}`,
      value: 100,
      contactId: contactA.id,
      ownerId: ownerA.id,
    });
    await createDeal({
      title: `B-${randomUUID()}`,
      value: 200,
      contactId: contactB.id,
      ownerId: ownerB.id,
    });

    const result = await listDealsByOwner(ownerA.id);

    expect(result.map((d) => d.id)).toEqual([a.id]);
  });
});

describe("createListDealsByContact", () => {
  it("returns only the given contact's deals, across owners", async () => {
    const ownerA = await createOwner();
    const ownerB = await createOwner();
    const contact = await createContactFor(ownerA.id);
    const otherContact = await createContactFor(ownerB.id);
    const a = await createDeal({
      title: `A-${randomUUID()}`,
      value: 100,
      contactId: contact.id,
      ownerId: ownerA.id,
    });
    const b = await createDeal({
      title: `B-${randomUUID()}`,
      value: 200,
      contactId: contact.id,
      ownerId: ownerB.id,
    });
    await createDeal({
      title: `C-${randomUUID()}`,
      value: 300,
      contactId: otherContact.id,
      ownerId: ownerB.id,
    });

    const result = await listDealsByContact(contact.id);

    expect(result.map((d) => d.id)).toEqual(
      expect.arrayContaining([a.id, b.id]),
    );
    expect(result).toHaveLength(2);
  });
});

describe("createListDealsByContactAndOwner", () => {
  it("returns only deals matching both the contact and the owner", async () => {
    const ownerA = await createOwner();
    const ownerB = await createOwner();
    const contact = await createContactFor(ownerA.id);
    const otherContact = await createContactFor(ownerB.id);
    const a = await createDeal({
      title: `A-${randomUUID()}`,
      value: 100,
      contactId: contact.id,
      ownerId: ownerA.id,
    });
    await createDeal({
      title: `B-${randomUUID()}`,
      value: 200,
      contactId: contact.id,
      ownerId: ownerB.id,
    });
    await createDeal({
      title: `C-${randomUUID()}`,
      value: 300,
      contactId: otherContact.id,
      ownerId: ownerA.id,
    });

    const result = await listDealsByContactAndOwner(contact.id, ownerA.id);

    expect(result.map((d) => d.id)).toEqual([a.id]);
  });
});

describe("createUpdateDeal", () => {
  it("updates the given fields and leaves the rest unchanged", async () => {
    const owner = await createOwner();
    const contact = await createContactFor(owner.id);
    const created = await createDeal({
      title: "Big Deal",
      value: 100,
      contactId: contact.id,
      ownerId: owner.id,
    });

    const updated = await updateDeal(created.id, { title: "Bigger Deal" });

    expect(updated).toMatchObject({
      id: created.id,
      title: "Bigger Deal",
      value: 100,
    });
  });

  it("updates stage and closedAt together", async () => {
    const owner = await createOwner();
    const contact = await createContactFor(owner.id);
    const created = await createDeal({
      title: "Big Deal",
      value: 100,
      contactId: contact.id,
      ownerId: owner.id,
    });
    const closedAt = new Date();

    const updated = await updateDeal(created.id, { stage: "WON", closedAt });

    expect(updated.stage).toBe("WON");
    expect(updated.closedAt).toEqual(closedAt);
  });
});

describe("createDeleteDeal", () => {
  it("makes the deal unreachable through findDealById and listAllDeals", async () => {
    const owner = await createOwner();
    const contact = await createContactFor(owner.id);
    const created = await createDeal({
      title: "Big Deal",
      value: 100,
      contactId: contact.id,
      ownerId: owner.id,
    });

    await deleteDeal(created.id);

    expect(await findDealById(created.id)).toBeNull();
    expect((await listAllDeals()).map((d) => d.id)).not.toContain(created.id);
  });
});

describe("createHasActiveDealsForContact", () => {
  it("returns true when the contact has a non-deleted deal", async () => {
    const owner = await createOwner();
    const contact = await createContactFor(owner.id);
    await createDeal({
      title: "Big Deal",
      value: 100,
      contactId: contact.id,
      ownerId: owner.id,
    });

    expect(await hasActiveDealsForContact(contact.id)).toBe(true);
  });

  it("returns false once the contact's only deal is deleted", async () => {
    const owner = await createOwner();
    const contact = await createContactFor(owner.id);
    const deal = await createDeal({
      title: "Big Deal",
      value: 100,
      contactId: contact.id,
      ownerId: owner.id,
    });
    await deleteDeal(deal.id);

    expect(await hasActiveDealsForContact(contact.id)).toBe(false);
  });

  it("returns false for a contact with no deals", async () => {
    const owner = await createOwner();
    const contact = await createContactFor(owner.id);

    expect(await hasActiveDealsForContact(contact.id)).toBe(false);
  });
});
