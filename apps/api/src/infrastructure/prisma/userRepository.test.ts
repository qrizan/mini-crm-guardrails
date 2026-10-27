import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../config.js";
import { createPrismaClient } from "./client.js";
import { createFindUserByEmail } from "./userRepository.js";

const prisma = createPrismaClient(loadConfig(process.env).databaseUrl);
const findUserByEmail = createFindUserByEmail(prisma);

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
