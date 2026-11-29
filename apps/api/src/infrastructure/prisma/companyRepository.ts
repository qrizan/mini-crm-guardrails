import type {
  CompanyRecord,
  CreateCompany,
  DeleteCompany,
  FindCompanyById,
  ListAllCompanies,
  ListCompaniesByOwner,
  UpdateCompany,
} from "../../application/company.js";
import type { Company, PrismaClient } from "./generated/client.js";

/**
 * `deletedAt` is an infrastructure-level filter, not a domain field — strip
 * it so it never leaks into an API response (see docs/specs/0012-delete.md).
 */
function toCompanyRecord(company: Company): CompanyRecord {
  return {
    id: company.id,
    name: company.name,
    website: company.website,
    notes: company.notes,
    ownerId: company.ownerId,
    createdAt: company.createdAt,
    updatedAt: company.updatedAt,
  };
}

export function createCreateCompany(prisma: PrismaClient): CreateCompany {
  return async (input) =>
    toCompanyRecord(await prisma.company.create({ data: input }));
}

export function createFindCompanyById(prisma: PrismaClient): FindCompanyById {
  return async (id) => {
    const company = await prisma.company.findFirst({
      where: { id, deletedAt: null },
    });
    return company ? toCompanyRecord(company) : null;
  };
}

export function createListAllCompanies(prisma: PrismaClient): ListAllCompanies {
  return async () =>
    (await prisma.company.findMany({ where: { deletedAt: null } })).map(
      toCompanyRecord,
    );
}

export function createListCompaniesByOwner(
  prisma: PrismaClient,
): ListCompaniesByOwner {
  return async (ownerId) =>
    (
      await prisma.company.findMany({ where: { ownerId, deletedAt: null } })
    ).map(toCompanyRecord);
}

export function createUpdateCompany(prisma: PrismaClient): UpdateCompany {
  return async (id, patch) =>
    toCompanyRecord(
      await prisma.company.update({ where: { id }, data: patch }),
    );
}

export function createDeleteCompany(prisma: PrismaClient): DeleteCompany {
  return async (id) => {
    await prisma.company.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  };
}
