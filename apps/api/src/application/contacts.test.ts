import { describe, expect, it, vi } from "vitest";
import {
  createContactForUser,
  deleteContactForUser,
  getContactForUser,
  listContactsForUser,
  updateContactForUser,
} from "./contacts.js";
import type { ContactRecord } from "./contact.js";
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
const otherSales: PublicUser = {
  id: "sales-2",
  email: "o@example.com",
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

const contact: ContactRecord = {
  id: "ct1",
  name: "Jane",
  email: null,
  phone: null,
  title: null,
  notes: null,
  companyId: "c1",
  ownerId: "sales-1",
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("createContactForUser", () => {
  it("sets ownerId to the current user's id when the company is visible to them", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(company);
    const createContact = vi.fn().mockResolvedValue(contact);
    const createAuditLogEntry = vi.fn();

    const result = await createContactForUser(
      findCompanyById,
      createContact,
      createAuditLogEntry,
      sales,
      { name: "Jane", companyId: "c1" },
    );

    expect(result).toEqual(contact);
    expect(createContact).toHaveBeenCalledWith({
      name: "Jane",
      companyId: "c1",
      ownerId: "sales-1",
    });
  });

  it("records an audit log entry for the created contact", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(company);
    const createContact = vi.fn().mockResolvedValue(contact);
    const createAuditLogEntry = vi.fn();

    await createContactForUser(
      findCompanyById,
      createContact,
      createAuditLogEntry,
      sales,
      { name: "Jane", companyId: "c1" },
    );

    expect(createAuditLogEntry).toHaveBeenCalledWith({
      actorId: "sales-1",
      action: "CREATE",
      entityType: "CONTACT",
      entityId: "ct1",
    });
  });

  it("returns null without creating when the company does not exist", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(null);
    const createContact = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await createContactForUser(
      findCompanyById,
      createContact,
      createAuditLogEntry,
      sales,
      { name: "Jane", companyId: "unknown" },
    );

    expect(result).toBeNull();
    expect(createContact).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("returns null without creating when a sales rep names a company they don't own", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(company);
    const createContact = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await createContactForUser(
      findCompanyById,
      createContact,
      createAuditLogEntry,
      otherSales,
      { name: "Jane", companyId: "c1" },
    );

    expect(result).toBeNull();
    expect(createContact).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("allows a manager to attach a contact to any company", async () => {
    const findCompanyById = vi.fn().mockResolvedValue(company);
    const createContact = vi.fn().mockResolvedValue(contact);
    const createAuditLogEntry = vi.fn();

    const result = await createContactForUser(
      findCompanyById,
      createContact,
      createAuditLogEntry,
      manager,
      { name: "Jane", companyId: "c1" },
    );

    expect(result).toEqual(contact);
    expect(createContact).toHaveBeenCalledWith({
      name: "Jane",
      companyId: "c1",
      ownerId: "manager-1",
    });
  });
});

describe("getContactForUser", () => {
  it("returns the contact for its owner", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);

    const result = await getContactForUser(findContactById, sales, "ct1");

    expect(result).toEqual(contact);
  });

  it("returns the contact for a manager regardless of owner", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);

    const result = await getContactForUser(findContactById, manager, "ct1");

    expect(result).toEqual(contact);
  });

  it("returns null for a sales rep who does not own the contact", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);

    const result = await getContactForUser(findContactById, otherSales, "ct1");

    expect(result).toBeNull();
  });

  it("returns null when the contact does not exist", async () => {
    const findContactById = vi.fn().mockResolvedValue(null);

    const result = await getContactForUser(findContactById, manager, "unknown");

    expect(result).toBeNull();
  });
});

describe("listContactsForUser", () => {
  it("lists every contact for a manager with no companyId filter", async () => {
    const listAllContacts = vi.fn().mockResolvedValue([contact]);
    const listContactsByOwner = vi.fn();
    const listContactsByCompany = vi.fn();
    const listContactsByCompanyAndOwner = vi.fn();

    const result = await listContactsForUser(
      listAllContacts,
      listContactsByOwner,
      listContactsByCompany,
      listContactsByCompanyAndOwner,
      manager,
      undefined,
    );

    expect(result).toEqual([contact]);
    expect(listContactsByOwner).not.toHaveBeenCalled();
    expect(listContactsByCompany).not.toHaveBeenCalled();
  });

  it("lists a manager's contacts filtered by companyId", async () => {
    const listAllContacts = vi.fn();
    const listContactsByOwner = vi.fn();
    const listContactsByCompany = vi.fn().mockResolvedValue([contact]);
    const listContactsByCompanyAndOwner = vi.fn();

    const result = await listContactsForUser(
      listAllContacts,
      listContactsByOwner,
      listContactsByCompany,
      listContactsByCompanyAndOwner,
      manager,
      "c1",
    );

    expect(result).toEqual([contact]);
    expect(listContactsByCompany).toHaveBeenCalledWith("c1");
    expect(listAllContacts).not.toHaveBeenCalled();
  });

  it("lists only the sales rep's own contacts with no companyId filter", async () => {
    const listAllContacts = vi.fn();
    const listContactsByOwner = vi.fn().mockResolvedValue([contact]);
    const listContactsByCompany = vi.fn();
    const listContactsByCompanyAndOwner = vi.fn();

    const result = await listContactsForUser(
      listAllContacts,
      listContactsByOwner,
      listContactsByCompany,
      listContactsByCompanyAndOwner,
      sales,
      undefined,
    );

    expect(result).toEqual([contact]);
    expect(listContactsByOwner).toHaveBeenCalledWith("sales-1");
    expect(listAllContacts).not.toHaveBeenCalled();
  });

  it("lists a sales rep's contacts filtered by companyId, bounded by ownership", async () => {
    const listAllContacts = vi.fn();
    const listContactsByOwner = vi.fn();
    const listContactsByCompany = vi.fn();
    const listContactsByCompanyAndOwner = vi.fn().mockResolvedValue([contact]);

    const result = await listContactsForUser(
      listAllContacts,
      listContactsByOwner,
      listContactsByCompany,
      listContactsByCompanyAndOwner,
      sales,
      "c1",
    );

    expect(result).toEqual([contact]);
    expect(listContactsByCompanyAndOwner).toHaveBeenCalledWith("c1", "sales-1");
    expect(listContactsByCompany).not.toHaveBeenCalled();
  });
});

describe("updateContactForUser", () => {
  it("updates the contact when the sales rep owns it", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);
    const updated = { ...contact, name: "Jane Doe" };
    const updateContact = vi.fn().mockResolvedValue(updated);
    const createAuditLogEntry = vi.fn();

    const result = await updateContactForUser(
      findContactById,
      updateContact,
      createAuditLogEntry,
      sales,
      "ct1",
      { name: "Jane Doe" },
    );

    expect(result).toEqual(updated);
    expect(updateContact).toHaveBeenCalledWith("ct1", { name: "Jane Doe" });
  });

  it("records an audit log entry for the updated contact", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);
    const updateContact = vi.fn().mockResolvedValue(contact);
    const createAuditLogEntry = vi.fn();

    await updateContactForUser(
      findContactById,
      updateContact,
      createAuditLogEntry,
      sales,
      "ct1",
      { name: "Jane Doe" },
    );

    expect(createAuditLogEntry).toHaveBeenCalledWith({
      actorId: "sales-1",
      action: "UPDATE",
      entityType: "CONTACT",
      entityId: "ct1",
    });
  });

  it("returns null and does not call updateContact for a sales rep who does not own it", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);
    const updateContact = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await updateContactForUser(
      findContactById,
      updateContact,
      createAuditLogEntry,
      otherSales,
      "ct1",
      { name: "Nope" },
    );

    expect(result).toBeNull();
    expect(updateContact).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("returns null when the contact does not exist", async () => {
    const findContactById = vi.fn().mockResolvedValue(null);
    const updateContact = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await updateContactForUser(
      findContactById,
      updateContact,
      createAuditLogEntry,
      manager,
      "missing",
      { name: "Nope" },
    );

    expect(result).toBeNull();
    expect(updateContact).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });
});

describe("deleteContactForUser", () => {
  it("deletes the contact when the sales rep owns it and it has no active deals", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);
    const hasActiveDealsForContact = vi.fn().mockResolvedValue(false);
    const deleteContact = vi.fn().mockResolvedValue(undefined);
    const createAuditLogEntry = vi.fn();

    const result = await deleteContactForUser(
      findContactById,
      hasActiveDealsForContact,
      deleteContact,
      createAuditLogEntry,
      sales,
      "ct1",
    );

    expect(result).toEqual({ status: "ok" });
    expect(deleteContact).toHaveBeenCalledWith("ct1");
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      actorId: "sales-1",
      action: "DELETE",
      entityType: "CONTACT",
      entityId: "ct1",
    });
  });

  it("returns has-active-deals and does not delete when the contact still has an active deal", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);
    const hasActiveDealsForContact = vi.fn().mockResolvedValue(true);
    const deleteContact = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await deleteContactForUser(
      findContactById,
      hasActiveDealsForContact,
      deleteContact,
      createAuditLogEntry,
      sales,
      "ct1",
    );

    expect(result).toEqual({ status: "has-active-deals" });
    expect(deleteContact).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("returns not-found and does not delete for a sales rep who does not own it", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);
    const hasActiveDealsForContact = vi.fn();
    const deleteContact = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await deleteContactForUser(
      findContactById,
      hasActiveDealsForContact,
      deleteContact,
      createAuditLogEntry,
      otherSales,
      "ct1",
    );

    expect(result).toEqual({ status: "not-found" });
    expect(hasActiveDealsForContact).not.toHaveBeenCalled();
    expect(deleteContact).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("returns not-found when the contact does not exist", async () => {
    const findContactById = vi.fn().mockResolvedValue(null);
    const hasActiveDealsForContact = vi.fn();
    const deleteContact = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await deleteContactForUser(
      findContactById,
      hasActiveDealsForContact,
      deleteContact,
      createAuditLogEntry,
      manager,
      "missing",
    );

    expect(result).toEqual({ status: "not-found" });
    expect(deleteContact).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });
});
