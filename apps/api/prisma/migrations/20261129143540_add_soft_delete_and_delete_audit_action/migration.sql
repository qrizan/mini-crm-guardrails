-- AlterTable
ALTER TABLE `AuditLogEntry` MODIFY `action` ENUM('CREATE', 'UPDATE', 'DELETE') NOT NULL;

-- AlterTable
ALTER TABLE `Company` ADD COLUMN `deletedAt` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `Contact` ADD COLUMN `deletedAt` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `Deal` ADD COLUMN `deletedAt` DATETIME(3) NULL;
