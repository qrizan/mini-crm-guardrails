import type {
  CreateAuditLogEntry,
  ListAuditLogEntries,
} from "../../application/auditLogEntry.js";
import type { PrismaClient } from "./generated/client.js";

export function createCreateAuditLogEntry(
  prisma: PrismaClient,
): CreateAuditLogEntry {
  return (input) => prisma.auditLogEntry.create({ data: input });
}

export function createListAuditLogEntries(
  prisma: PrismaClient,
): ListAuditLogEntries {
  return (filter) =>
    prisma.auditLogEntry.findMany({
      where: filter,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
}
