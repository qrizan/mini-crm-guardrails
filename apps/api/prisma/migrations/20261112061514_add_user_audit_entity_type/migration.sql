-- AlterTable
ALTER TABLE `AuditLogEntry` MODIFY `entityType` ENUM('COMPANY', 'CONTACT', 'DEAL', 'USER') NOT NULL;
