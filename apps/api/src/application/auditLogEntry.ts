export type AuditAction = "CREATE" | "UPDATE";
export type AuditEntityType = "COMPANY" | "CONTACT" | "DEAL";

export interface AuditLogEntryRecord {
  id: string;
  actorId: string;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  createdAt: Date;
}

export interface CreateAuditLogEntryInput {
  actorId: string;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
}

export interface AuditLogFilter {
  entityType?: AuditEntityType;
  entityId?: string;
}

export type CreateAuditLogEntry = (
  input: CreateAuditLogEntryInput,
) => Promise<AuditLogEntryRecord>;

export type ListAuditLogEntries = (
  filter: AuditLogFilter,
) => Promise<AuditLogEntryRecord[]>;
