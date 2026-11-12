import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../config.js";
import { createPrismaClient } from "./client.js";
import {
  createCreateUser,
  createFindUserByEmail,
  createFindUserById,
  createListAllUsers,
  createUpdateUserRole,
} from "./userRepository.js";

const prisma = createPrismaClient(loadConfig(process.env).databaseUrl);
const createUser = createCreateUser(prisma);
const findUserByEmail = createFindUserByEmail(prisma);
const findUserById = createFindUserById(prisma);
const listAllUsers = createListAllUsers(prisma);
const updateUserRole = createUpdateUserRole(prisma);

afterAll(async () => {
  await prisma.$disconnect();
});

describe("createFindUserByEmail", () => {
  it("returns the user when the email exists", async () => {
    const email = `${randomUUID()}@example.com`;
    await prisma.user.create({
      data: { email, passwordHash: "hash", role: "SALES" },
    });

    const found = await findUserByEmail(email);

    expect(found).toMatchObject({ email, passwordHash: "hash", role: "SALES" });
  });

  it("returns null when the email does not exist", async () => {
    const found = await findUserByEmail(`${randomUUID()}@example.com`);

    expect(found).toBeNull();
  });
});

describe("createFindUserById", () => {
  it("returns the user when the id exists", async () => {
    const email = `${randomUUID()}@example.com`;
    const created = await prisma.user.create({
      data: { email, passwordHash: "hash", role: "MANAGER" },
    });

    const found = await findUserById(created.id);

    expect(found).toMatchObject({
      email,
      passwordHash: "hash",
      role: "MANAGER",
    });
  });

  it("returns null when the id does not exist", async () => {
    const found = await findUserById(randomUUID());

    expect(found).toBeNull();
  });
});

describe("createCreateUser", () => {
  it("creates a user with the given email, passwordHash, and role", async () => {
    const email = `${randomUUID()}@example.com`;

    const created = await createUser({
      email,
      passwordHash: "hash",
      role: "SALES",
    });

    expect(created).toMatchObject({
      email,
      passwordHash: "hash",
      role: "SALES",
    });
  });
});

describe("createListAllUsers", () => {
  it("returns users across roles", async () => {
    const a = await createUser({
      email: `${randomUUID()}@example.com`,
      passwordHash: "hash",
      role: "MANAGER",
    });
    const b = await createUser({
      email: `${randomUUID()}@example.com`,
      passwordHash: "hash",
      role: "SALES",
    });

    const all = await listAllUsers();

    expect(all.map((u) => u.id)).toEqual(expect.arrayContaining([a.id, b.id]));
  });
});

describe("createUpdateUserRole", () => {
  it("updates the role and leaves the rest unchanged", async () => {
    const email = `${randomUUID()}@example.com`;
    const created = await createUser({
      email,
      passwordHash: "hash",
      role: "SALES",
    });

    const updated = await updateUserRole(created.id, "MANAGER");

    expect(updated).toMatchObject({ id: created.id, email, role: "MANAGER" });
  });
});
