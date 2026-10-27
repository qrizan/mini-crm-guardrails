import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../config.js";
import { createPrismaClient } from "./client.js";

const prisma = createPrismaClient(loadConfig(process.env).databaseUrl);

afterAll(async () => {
  await prisma.$disconnect();
});

describe("User model", () => {
  it("stores a user with a role and round-trips it", async () => {
    const email = `${randomUUID()}@example.com`;

    const created = await prisma.user.create({
      data: { email, passwordHash: "hash", role: "ADMIN" },
    });

    expect(created.email).toBe(email);
    expect(created.role).toBe("ADMIN");
    expect(created.passwordHash).toBe("hash");

    const found = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(found.id).toBe(created.id);
  });

  it("rejects a second user with the same email", async () => {
    const email = `${randomUUID()}@example.com`;
    await prisma.user.create({
      data: { email, passwordHash: "hash", role: "SALES" },
    });

    await expect(
      prisma.user.create({
        data: { email, passwordHash: "other-hash", role: "SALES" },
      }),
    ).rejects.toThrow();
  });
});
