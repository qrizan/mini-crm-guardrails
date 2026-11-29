import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../config.js";
import { createPrismaClient } from "./client.js";
import {
  createCreateCompany,
  createDeleteCompany,
  createFindCompanyById,
  createListAllCompanies,
  createListCompaniesByOwner,
  createUpdateCompany,
} from "./companyRepository.js";

const prisma = createPrismaClient(loadConfig(process.env).databaseUrl);
const createCompany = createCreateCompany(prisma);
const findCompanyById = createFindCompanyById(prisma);
const listAllCompanies = createListAllCompanies(prisma);
const listCompaniesByOwner = createListCompaniesByOwner(prisma);
const updateCompany = createUpdateCompany(prisma);
const deleteCompany = createDeleteCompany(prisma);

afterAll(async () => {
  await prisma.$disconnect();
});

async function createOwner(role: "MANAGER" | "SALES" = "SALES") {
  return prisma.user.create({
    data: { email: `${randomUUID()}@example.com`, passwordHash: "hash", role },
  });
}

describe("createCreateCompany", () => {
  it("creates a company owned by the given user", async () => {
    const owner = await createOwner();

    const company = await createCompany({ name: "Acme", ownerId: owner.id });

    expect(company).toMatchObject({
      name: "Acme",
      website: null,
      notes: null,
      ownerId: owner.id,
    });
    expect(company).not.toHaveProperty("deletedAt");
  });
});

describe("createFindCompanyById", () => {
  it("returns the company when the id exists", async () => {
    const owner = await createOwner();
    const created = await createCompany({ name: "Acme", ownerId: owner.id });

    const found = await findCompanyById(created.id);

    expect(found).toMatchObject({ id: created.id, name: "Acme" });
  });

  it("returns null when the id does not exist", async () => {
    const found = await findCompanyById(randomUUID());

    expect(found).toBeNull();
  });

  it("returns null when the company is soft-deleted", async () => {
    const owner = await createOwner();
    const created = await createCompany({ name: "Acme", ownerId: owner.id });
    await deleteCompany(created.id);

    const found = await findCompanyById(created.id);

    expect(found).toBeNull();
  });
});

describe("createListAllCompanies", () => {
  it("returns companies across owners", async () => {
    const ownerA = await createOwner();
    const ownerB = await createOwner();
    const a = await createCompany({
      name: `A-${randomUUID()}`,
      ownerId: ownerA.id,
    });
    const b = await createCompany({
      name: `B-${randomUUID()}`,
      ownerId: ownerB.id,
    });

    const all = await listAllCompanies();

    expect(all.map((c) => c.id)).toEqual(expect.arrayContaining([a.id, b.id]));
  });

  it("excludes soft-deleted companies", async () => {
    const owner = await createOwner();
    const deleted = await createCompany({
      name: `D-${randomUUID()}`,
      ownerId: owner.id,
    });
    await deleteCompany(deleted.id);

    const all = await listAllCompanies();

    expect(all.map((c) => c.id)).not.toContain(deleted.id);
  });
});

describe("createListCompaniesByOwner", () => {
  it("returns only the given owner's companies", async () => {
    const ownerA = await createOwner();
    const ownerB = await createOwner();
    const a = await createCompany({
      name: `A-${randomUUID()}`,
      ownerId: ownerA.id,
    });
    await createCompany({ name: `B-${randomUUID()}`, ownerId: ownerB.id });

    const result = await listCompaniesByOwner(ownerA.id);

    expect(result.map((c) => c.id)).toEqual([a.id]);
  });
});

describe("createUpdateCompany", () => {
  it("updates the given fields and leaves the rest unchanged", async () => {
    const owner = await createOwner();
    const created = await createCompany({
      name: "Acme",
      website: "https://acme.example",
      ownerId: owner.id,
    });

    const updated = await updateCompany(created.id, { name: "Acme Corp" });

    expect(updated).toMatchObject({
      id: created.id,
      name: "Acme Corp",
      website: "https://acme.example",
    });
  });
});

describe("createDeleteCompany", () => {
  it("makes the company unreachable through findCompanyById and listAllCompanies", async () => {
    const owner = await createOwner();
    const created = await createCompany({ name: "Acme", ownerId: owner.id });

    await deleteCompany(created.id);

    expect(await findCompanyById(created.id)).toBeNull();
    expect((await listAllCompanies()).map((c) => c.id)).not.toContain(
      created.id,
    );
  });
});
