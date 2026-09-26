import { afterAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../config.js";
import { createPrismaClient } from "./client.js";

const prisma = createPrismaClient(loadConfig(process.env).databaseUrl);

afterAll(async () => {
  await prisma.$disconnect();
});

describe("createPrismaClient", () => {
  it("connects to the test database", async () => {
    const rows = await prisma.$queryRaw<
      { name: string }[]
    >`SELECT DATABASE() AS name`;

    expect(rows[0]?.name).toBe("mini_crm_test");
  }, 15000);
});
