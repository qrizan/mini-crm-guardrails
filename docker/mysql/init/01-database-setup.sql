CREATE DATABASE IF NOT EXISTS mini_crm_test;
GRANT ALL PRIVILEGES ON mini_crm_test.* TO 'app'@'%';
GRANT CREATE, ALTER, DROP, INDEX, REFERENCES ON `prisma_migrate_shadow_db%`.* TO 'app'@'%';
