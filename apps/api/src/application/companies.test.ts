import { describe, expect, it, vi } from "vitest";
import {
  createCompanyForUser,
  deleteCompanyForUser,
  getCompanyForUser,
  listCompaniesForUser,
  updateCompanyForUser,
} from "./companies.js";
import type { CompanyRecord } from "./company.js";
import type { PublicUser } from "./user.js";

const manager: PublicUser = {
  id: "manager-1",
  email: "m@example.com",
  role: "MANAGER",
};
const sales: PublicUser = {
  id: "sales-1",
  email: "s@example.com",
  role: "SALES",
};

const company: CompanyRecord = {
  id: "c1",
  name: "Acme",
  website: null,
  notes: null,
  ownerId: "sales-1",
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("createCompanyForUser", () => {
  it("sets ownerId to the current user's id, ignoring any ownerId in the input", async () => {
    const createCompany = vi.fn().mockResolvedValue(company);
    const createAuditLogEntry = vi.fn();

    await createCompanyForUser(createCompany, createAuditLogEntry, sales, {
      name: "Acme",
    });

    expect(createCompany).toHaveBeenCalledWith({
      name: "Acme",
      ownerId: "sales-1",
    });
  });

  it("records an audit log entry for the created company", async () => {
    const createCompany = vi.fn().mockResolvedValue(company);
    const createAuditLogEntry = vi.fn();

    await createCompanyForUser(createCompany, createAuditLogEntry, sales, {
      name: "Acme",
    });

    expect(createAuditLogEntry).toHaveBeenCalledWith({
      actorId: "sales-1",
      action: "CREATE",
      entityType: "COMPANY",
      entityId: "c1",
    });
  });
});

describe("getCompanyForUser", () => {
  it("returns the company for its owner", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(company);

    const result = await getCompanyForUser(findCompanyById, sales, "c1");

    expect(result).toEqual(company);
  });

  it("returns the company for a manager regardless of owner", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(company);

    const result = await getCompanyForUser(findCompanyById, manager, "c1");

    expect(result).toEqual(company);
  });

  it("returns null for a sales rep who does not own the company", async () => {
    const otherSales: PublicUser = {
      id: "sales-2",
      email: "o@example.com",
      role: "SALES",
    };
    const findCompanyById = vi.fn().mockResolvedValue(company);

    const result = await getCompanyForUser(findCompanyById, otherSales, "c1");

    expect(result).toBeNull();
  });

  it("returns null when the company does not exist", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(null);

    const result = await getCompanyForUser(findCompanyById, manager, "unknown");

    expect(result).toBeNull();
  });
});

describe("listCompaniesForUser", () => {
  it("lists every company for a manager", async () => {
    const listAllCompanies = vi.fn().mockResolvedValue([company]);
    const listCompaniesByOwner = vi.fn();

    const result = await listCompaniesForUser(
      listAllCompanies,
      listCompaniesByOwner,
      manager,
    );

    expect(result).toEqual([company]);
    expect(listCompaniesByOwner).not.toHaveBeenCalled();
  });

  it("lists only the current user's companies for a sales rep", async () => {
    const listAllCompanies = vi.fn();
    const listCompaniesByOwner = vi.fn().mockResolvedValue([company]);

    const result = await listCompaniesForUser(
      listAllCompanies,
      listCompaniesByOwner,
      sales,
    );

    expect(result).toEqual([company]);
    expect(listCompaniesByOwner).toHaveBeenCalledWith("sales-1");
    expect(listAllCompanies).not.toHaveBeenCalled();
  });
});

describe("updateCompanyForUser", () => {
  it("updates the company when the sales rep owns it", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(company);
    const updated = { ...company, name: "Acme Corp" };
    const updateCompany = vi.fn().mockResolvedValue(updated);
    const createAuditLogEntry = vi.fn();

    const result = await updateCompanyForUser(
      findCompanyById,
      updateCompany,
      createAuditLogEntry,
      sales,
      "c1",
      {
        name: "Acme Corp",
      },
    );

    expect(result).toEqual(updated);
    expect(updateCompany).toHaveBeenCalledWith("c1", { name: "Acme Corp" });
  });

  it("records an audit log entry for the updated company", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(company);
    const updateCompany = vi.fn().mockResolvedValue(company);
    const createAuditLogEntry = vi.fn();

    await updateCompanyForUser(
      findCompanyById,
      updateCompany,
      createAuditLogEntry,
      sales,
      "c1",
      { name: "Acme Corp" },
    );

    expect(createAuditLogEntry).toHaveBeenCalledWith({
      actorId: "sales-1",
      action: "UPDATE",
      entityType: "COMPANY",
      entityId: "c1",
    });
  });

  it("returns null and does not call updateCompany for a sales rep who does not own it", async () => {
    const otherSales: PublicUser = {
      id: "sales-2",
      email: "o@example.com",
      role: "SALES",
    };
    const findCompanyById = vi.fn().mockResolvedValue(company);
    const updateCompany = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await updateCompanyForUser(
      findCompanyById,
      updateCompany,
      createAuditLogEntry,
      otherSales,
      "c1",
      {
        name: "Nope",
      },
    );

    expect(result).toBeNull();
    expect(updateCompany).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("returns null when the company does not exist", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(null);
    const updateCompany = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await updateCompanyForUser(
      findCompanyById,
      updateCompany,
      createAuditLogEntry,
      manager,
      "missing",
      {
        name: "Nope",
      },
    );

    expect(result).toBeNull();
    expect(updateCompany).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });
});

describe("deleteCompanyForUser", () => {
  it("deletes the company when the sales rep owns it and it has no active contacts", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(company);
    const hasActiveContactsForCompany = vi.fn().mockResolvedValue(false);
    const deleteCompany = vi.fn().mockResolvedValue(undefined);
    const createAuditLogEntry = vi.fn();

    const result = await deleteCompanyForUser(
      findCompanyById,
      hasActiveContactsForCompany,
      deleteCompany,
      createAuditLogEntry,
      sales,
      "c1",
    );

    expect(result).toEqual({ status: "ok" });
    expect(deleteCompany).toHaveBeenCalledWith("c1");
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      actorId: "sales-1",
      action: "DELETE",
      entityType: "COMPANY",
      entityId: "c1",
    });
  });

  it("returns has-active-contacts and does not delete when the company still has an active contact", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(company);
    const hasActiveContactsForCompany = vi.fn().mockResolvedValue(true);
    const deleteCompany = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await deleteCompanyForUser(
      findCompanyById,
      hasActiveContactsForCompany,
      deleteCompany,
      createAuditLogEntry,
      sales,
      "c1",
    );

    expect(result).toEqual({ status: "has-active-contacts" });
    expect(deleteCompany).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("returns not-found and does not delete for a sales rep who does not own it", async () => {
    const otherSales: PublicUser = {
      id: "sales-2",
      email: "o@example.com",
      role: "SALES",
    };
    const findCompanyById = vi.fn().mockResolvedValue(company);
    const hasActiveContactsForCompany = vi.fn();
    const deleteCompany = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await deleteCompanyForUser(
      findCompanyById,
      hasActiveContactsForCompany,
      deleteCompany,
      createAuditLogEntry,
      otherSales,
      "c1",
    );

    expect(result).toEqual({ status: "not-found" });
    expect(hasActiveContactsForCompany).not.toHaveBeenCalled();
    expect(deleteCompany).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("returns not-found when the company does not exist", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(null);
    const hasActiveContactsForCompany = vi.fn();
    const deleteCompany = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await deleteCompanyForUser(
      findCompanyById,
      hasActiveContactsForCompany,
      deleteCompany,
      createAuditLogEntry,
      manager,
      "missing",
    );

    expect(result).toEqual({ status: "not-found" });
    expect(deleteCompany).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });
});
