import type {
  CreateCompany,
  FindCompanyById,
  ListAllCompanies,
  ListCompaniesByOwner,
  UpdateCompany,
} from "../../application/company.js";
import type { PrismaClient } from "./generated/client.js";

export function createCreateCompany(prisma: PrismaClient): CreateCompany {
  return (input) => prisma.company.create({ data: input });
}

export function createFindCompanyById(prisma: PrismaClient): FindCompanyById {
  return (id) => prisma.company.findUnique({ where: { id } });
}

export function createListAllCompanies(prisma: PrismaClient): ListAllCompanies {
  return () => prisma.company.findMany();
}

export function createListCompaniesByOwner(
  prisma: PrismaClient,
): ListCompaniesByOwner {
  return (ownerId) => prisma.company.findMany({ where: { ownerId } });
}

export function createUpdateCompany(prisma: PrismaClient): UpdateCompany {
  return (id, patch) => prisma.company.update({ where: { id }, data: patch });
}
