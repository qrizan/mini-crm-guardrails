import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../config.js";
import { createPrismaClient } from "./client.js";
import {
  createCreateContact,
  createDeleteContact,
  createFindContactById,
  createHasActiveContactsForCompany,
  createListAllContacts,
  createListContactsByCompany,
  createListContactsByCompanyAndOwner,
  createListContactsByOwner,
  createUpdateContact,
} from "./contactRepository.js";

const prisma = createPrismaClient(loadConfig(process.env).databaseUrl);
const createContact = createCreateContact(prisma);
const findContactById = createFindContactById(prisma);
const listAllContacts = createListAllContacts(prisma);
const listContactsByOwner = createListContactsByOwner(prisma);
const listContactsByCompany = createListContactsByCompany(prisma);
const listContactsByCompanyAndOwner =
  createListContactsByCompanyAndOwner(prisma);
const updateContact = createUpdateContact(prisma);
const deleteContact = createDeleteContact(prisma);
const hasActiveContactsForCompany = createHasActiveContactsForCompany(prisma);

afterAll(async () => {
  await prisma.$disconnect();
});

async function createOwner(role: "MANAGER" | "SALES" = "SALES") {
  return prisma.user.create({
    data: { email: `${randomUUID()}@example.com`, passwordHash: "hash", role },
  });
}

async function createCompanyFor(ownerId: string) {
  return prisma.company.create({
    data: { name: `Company-${randomUUID()}`, ownerId },
  });
}

describe("createCreateContact", () => {
  it("creates a contact owned by the given user, attached to the given company", async () => {
    const owner = await createOwner();
    const company = await createCompanyFor(owner.id);

    const contact = await createContact({
      name: "Jane",
      companyId: company.id,
      ownerId: owner.id,
    });

    expect(contact).toMatchObject({
      name: "Jane",
      email: null,
      phone: null,
      title: null,
      notes: null,
      companyId: company.id,
      ownerId: owner.id,
    });
    expect(contact).not.toHaveProperty("deletedAt");
  });
});

describe("createFindContactById", () => {
  it("returns the contact when the id exists", async () => {
    const owner = await createOwner();
    const company = await createCompanyFor(owner.id);
    const created = await createContact({
      name: "Jane",
      companyId: company.id,
      ownerId: owner.id,
    });

    const found = await findContactById(created.id);

    expect(found).toMatchObject({ id: created.id, name: "Jane" });
  });

  it("returns null when the id does not exist", async () => {
    const found = await findContactById(randomUUID());

    expect(found).toBeNull();
  });
});

describe("createListAllContacts", () => {
  it("returns contacts across owners", async () => {
    const ownerA = await createOwner();
    const ownerB = await createOwner();
    const companyA = await createCompanyFor(ownerA.id);
    const companyB = await createCompanyFor(ownerB.id);
    const a = await createContact({
      name: `A-${randomUUID()}`,
      companyId: companyA.id,
      ownerId: ownerA.id,
    });
    const b = await createContact({
      name: `B-${randomUUID()}`,
      companyId: companyB.id,
      ownerId: ownerB.id,
    });

    const all = await listAllContacts();

    expect(all.map((c) => c.id)).toEqual(expect.arrayContaining([a.id, b.id]));
  });
});

describe("createListContactsByOwner", () => {
  it("returns only the given owner's contacts", async () => {
    const ownerA = await createOwner();
    const ownerB = await createOwner();
    const companyA = await createCompanyFor(ownerA.id);
    const companyB = await createCompanyFor(ownerB.id);
    const a = await createContact({
      name: `A-${randomUUID()}`,
      companyId: companyA.id,
      ownerId: ownerA.id,
    });
    await createContact({
      name: `B-${randomUUID()}`,
      companyId: companyB.id,
      ownerId: ownerB.id,
    });

    const result = await listContactsByOwner(ownerA.id);

    expect(result.map((c) => c.id)).toEqual([a.id]);
  });
});

describe("createListContactsByCompany", () => {
  it("returns only the given company's contacts, across owners", async () => {
    const ownerA = await createOwner();
    const ownerB = await createOwner();
    const company = await createCompanyFor(ownerA.id);
    const otherCompany = await createCompanyFor(ownerB.id);
    const a = await createContact({
      name: `A-${randomUUID()}`,
      companyId: company.id,
      ownerId: ownerA.id,
    });
    const b = await createContact({
      name: `B-${randomUUID()}`,
      companyId: company.id,
      ownerId: ownerB.id,
    });
    await createContact({
      name: `C-${randomUUID()}`,
      companyId: otherCompany.id,
      ownerId: ownerB.id,
    });

    const result = await listContactsByCompany(company.id);

    expect(result.map((c) => c.id)).toEqual(
      expect.arrayContaining([a.id, b.id]),
    );
    expect(result).toHaveLength(2);
  });
});

describe("createListContactsByCompanyAndOwner", () => {
  it("returns only contacts matching both the company and the owner", async () => {
    const ownerA = await createOwner();
    const ownerB = await createOwner();
    const company = await createCompanyFor(ownerA.id);
    const otherCompany = await createCompanyFor(ownerB.id);
    const a = await createContact({
      name: `A-${randomUUID()}`,
      companyId: company.id,
      ownerId: ownerA.id,
    });
    await createContact({
      name: `B-${randomUUID()}`,
      companyId: company.id,
      ownerId: ownerB.id,
    });
    await createContact({
      name: `C-${randomUUID()}`,
      companyId: otherCompany.id,
      ownerId: ownerA.id,
    });

    const result = await listContactsByCompanyAndOwner(company.id, ownerA.id);

    expect(result.map((c) => c.id)).toEqual([a.id]);
  });
});

describe("createUpdateContact", () => {
  it("updates the given fields and leaves the rest unchanged", async () => {
    const owner = await createOwner();
    const company = await createCompanyFor(owner.id);
    const created = await createContact({
      name: "Jane",
      email: "jane@example.com",
      companyId: company.id,
      ownerId: owner.id,
    });

    const updated = await updateContact(created.id, { name: "Jane Doe" });

    expect(updated).toMatchObject({
      id: created.id,
      name: "Jane Doe",
      email: "jane@example.com",
    });
  });
});

describe("createDeleteContact", () => {
  it("makes the contact unreachable through findContactById and listAllContacts", async () => {
    const owner = await createOwner();
    const company = await createCompanyFor(owner.id);
    const created = await createContact({
      name: "Jane",
      companyId: company.id,
      ownerId: owner.id,
    });

    await deleteContact(created.id);

    expect(await findContactById(created.id)).toBeNull();
    expect((await listAllContacts()).map((c) => c.id)).not.toContain(
      created.id,
    );
  });
});

describe("createHasActiveContactsForCompany", () => {
  it("returns true when the company has a non-deleted contact", async () => {
    const owner = await createOwner();
    const company = await createCompanyFor(owner.id);
    await createContact({
      name: "Jane",
      companyId: company.id,
      ownerId: owner.id,
    });

    expect(await hasActiveContactsForCompany(company.id)).toBe(true);
  });

  it("returns false once the company's only contact is deleted", async () => {
    const owner = await createOwner();
    const company = await createCompanyFor(owner.id);
    const contact = await createContact({
      name: "Jane",
      companyId: company.id,
      ownerId: owner.id,
    });
    await deleteContact(contact.id);

    expect(await hasActiveContactsForCompany(company.id)).toBe(false);
  });

  it("returns false for a company with no contacts", async () => {
    const owner = await createOwner();
    const company = await createCompanyFor(owner.id);

    expect(await hasActiveContactsForCompany(company.id)).toBe(false);
  });
});
