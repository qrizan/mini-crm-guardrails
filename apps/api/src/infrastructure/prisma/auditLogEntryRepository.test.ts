import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../config.js";
import {
  createCreateAuditLogEntry,
  createListAuditLogEntries,
} from "./auditLogEntryRepository.js";
import { createPrismaClient } from "./client.js";

const prisma = createPrismaClient(loadConfig(process.env).databaseUrl);
const createAuditLogEntry = createCreateAuditLogEntry(prisma);
const listAuditLogEntries = createListAuditLogEntries(prisma);

afterAll(async () => {
  await prisma.$disconnect();
});

async function createActor() {
  return prisma.user.create({
    data: {
      email: `${randomUUID()}@example.com`,
      passwordHash: "hash",
      role: "MANAGER",
    },
  });
}

describe("createCreateAuditLogEntry", () => {
  it("creates an entry with the given actor, action, entity type, and entity id", async () => {
    const actor = await createActor();

    const entry = await createAuditLogEntry({
      actorId: actor.id,
      action: "CREATE",
      entityType: "COMPANY",
      entityId: "c1",
    });

    expect(entry).toMatchObject({
      actorId: actor.id,
      action: "CREATE",
      entityType: "COMPANY",
      entityId: "c1",
    });
  });
});

describe("createListAuditLogEntries", () => {
  it("returns entries ordered by createdAt descending, most recent first", async () => {
    const actor = await createActor();
    const entityId = randomUUID();
    const first = await createAuditLogEntry({
      actorId: actor.id,
      action: "CREATE",
      entityType: "DEAL",
      entityId,
    });
    const second = await createAuditLogEntry({
      actorId: actor.id,
      action: "UPDATE",
      entityType: "DEAL",
      entityId,
    });

    const result = await listAuditLogEntries({ entityId });

    expect(result.map((e) => e.id)).toEqual([second.id, first.id]);
  });

  it("filters by entityType", async () => {
    const actor = await createActor();
    const dealEntityId = randomUUID();
    const contactEntityId = randomUUID();
    const dealEntry = await createAuditLogEntry({
      actorId: actor.id,
      action: "CREATE",
      entityType: "DEAL",
      entityId: dealEntityId,
    });
    await createAuditLogEntry({
      actorId: actor.id,
      action: "CREATE",
      entityType: "CONTACT",
      entityId: contactEntityId,
    });

    const result = await listAuditLogEntries({ entityType: "DEAL" });

    expect(result.map((e) => e.id)).toEqual(
      expect.arrayContaining([dealEntry.id]),
    );
    expect(result.every((e) => e.entityType === "DEAL")).toBe(true);
  });

  it("filters by entityType and entityId together", async () => {
    const actor = await createActor();
    const entityId = randomUUID();
    const match = await createAuditLogEntry({
      actorId: actor.id,
      action: "CREATE",
      entityType: "CONTACT",
      entityId,
    });
    await createAuditLogEntry({
      actorId: actor.id,
      action: "CREATE",
      entityType: "DEAL",
      entityId,
    });

    const result = await listAuditLogEntries({
      entityType: "CONTACT",
      entityId,
    });

    expect(result.map((e) => e.id)).toEqual([match.id]);
  });

  it("returns every entry when no filter is given", async () => {
    const actor = await createActor();
    const entry = await createAuditLogEntry({
      actorId: actor.id,
      action: "CREATE",
      entityType: "COMPANY",
      entityId: randomUUID(),
    });

    const result = await listAuditLogEntries({});

    expect(result.map((e) => e.id)).toEqual(expect.arrayContaining([entry.id]));
  });
});
