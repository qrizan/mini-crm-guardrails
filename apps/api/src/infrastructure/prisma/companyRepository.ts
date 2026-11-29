import type {
  CreateCompany,
  DeleteCompany,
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
  return (id) => prisma.company.findFirst({ where: { id, deletedAt: null } });
}

export function createListAllCompanies(prisma: PrismaClient): ListAllCompanies {
  return () => prisma.company.findMany({ where: { deletedAt: null } });
}

export function createListCompaniesByOwner(
  prisma: PrismaClient,
): ListCompaniesByOwner {
  return (ownerId) =>
    prisma.company.findMany({ where: { ownerId, deletedAt: null } });
}

export function createUpdateCompany(prisma: PrismaClient): UpdateCompany {
  return (id, patch) => prisma.company.update({ where: { id }, data: patch });
}

export function createDeleteCompany(prisma: PrismaClient): DeleteCompany {
  return async (id) => {
    await prisma.company.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  };
}
