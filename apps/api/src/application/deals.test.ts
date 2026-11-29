import { describe, expect, it, vi } from "vitest";
import {
  createDealForUser,
  deleteDealForUser,
  getDealForUser,
  listDealsForUser,
  updateDealForUser,
} from "./deals.js";
import type { ContactRecord } from "./contact.js";
import type { CreateDealInput, DealRecord, UpdateDealInput } from "./deal.js";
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

const deal: DealRecord = {
  id: "d1",
  title: "Big Deal",
  value: 1000,
  stage: "OPEN",
  contactId: "ct1",
  ownerId: "sales-1",
  notes: null,
  closedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("createDealForUser", () => {
  it("sets ownerId, defaults stage to OPEN, and leaves closedAt null when the contact is visible", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);
    const createDeal = vi.fn().mockResolvedValue(deal);
    const createAuditLogEntry = vi.fn();

    const result = await createDealForUser(
      findContactById,
      createDeal,
      createAuditLogEntry,
      sales,
      { title: "Big Deal", value: 1000, contactId: "ct1" },
    );

    expect(result).toEqual(deal);
    expect(createDeal).toHaveBeenCalledWith({
      title: "Big Deal",
      value: 1000,
      contactId: "ct1",
      stage: "OPEN",
      ownerId: "sales-1",
      closedAt: null,
    });
  });

  it("records an audit log entry for the created deal", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);
    const createDeal = vi.fn().mockResolvedValue(deal);
    const createAuditLogEntry = vi.fn();

    await createDealForUser(
      findContactById,
      createDeal,
      createAuditLogEntry,
      sales,
      { title: "Big Deal", value: 1000, contactId: "ct1" },
    );

    expect(createAuditLogEntry).toHaveBeenCalledWith({
      actorId: "sales-1",
      action: "CREATE",
      entityType: "DEAL",
      entityId: "d1",
    });
  });

  it("returns null without creating when the contact does not exist", async () => {
    const findContactById = vi.fn().mockResolvedValue(null);
    const createDeal = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await createDealForUser(
      findContactById,
      createDeal,
      createAuditLogEntry,
      sales,
      { title: "Big Deal", value: 1000, contactId: "unknown" },
    );

    expect(result).toBeNull();
    expect(createDeal).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("returns null without creating when a sales rep names a contact they don't own", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);
    const createDeal = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await createDealForUser(
      findContactById,
      createDeal,
      createAuditLogEntry,
      otherSales,
      { title: "Big Deal", value: 1000, contactId: "ct1" },
    );

    expect(result).toBeNull();
    expect(createDeal).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("allows a manager to attach a deal to any contact", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);
    const createDeal = vi.fn().mockResolvedValue(deal);
    const createAuditLogEntry = vi.fn();

    const result = await createDealForUser(
      findContactById,
      createDeal,
      createAuditLogEntry,
      manager,
      { title: "Big Deal", value: 1000, contactId: "ct1" },
    );

    expect(result).toEqual(deal);
    expect(createDeal).toHaveBeenCalledWith({
      title: "Big Deal",
      value: 1000,
      contactId: "ct1",
      stage: "OPEN",
      ownerId: "manager-1",
      closedAt: null,
    });
  });

  it("sets closedAt immediately when created directly as WON", async () => {
    const findContactById = vi.fn().mockResolvedValue(contact);
    const createDeal = vi.fn().mockResolvedValue(deal);
    const createAuditLogEntry = vi.fn();

    await createDealForUser(
      findContactById,
      createDeal,
      createAuditLogEntry,
      sales,
      { title: "Big Deal", value: 1000, contactId: "ct1", stage: "WON" },
    );

    expect(createDeal).toHaveBeenCalledTimes(1);
    const [input] = createDeal.mock.calls[0] as [CreateDealInput];
    expect(input.stage).toBe("WON");
    expect(input.closedAt).toBeInstanceOf(Date);
  });
});

describe("getDealForUser", () => {
  it("returns the deal for its owner", async () => {
    const findDealById = vi.fn().mockResolvedValue(deal);

    const result = await getDealForUser(findDealById, sales, "d1");

    expect(result).toEqual(deal);
  });

  it("returns the deal for a manager regardless of owner", async () => {
    const findDealById = vi.fn().mockResolvedValue(deal);

    const result = await getDealForUser(findDealById, manager, "d1");

    expect(result).toEqual(deal);
  });

  it("returns null for a sales rep who does not own the deal", async () => {
    const findDealById = vi.fn().mockResolvedValue(deal);

    const result = await getDealForUser(findDealById, otherSales, "d1");

    expect(result).toBeNull();
  });

  it("returns null when the deal does not exist", async () => {
    const findDealById = vi.fn().mockResolvedValue(null);

    const result = await getDealForUser(findDealById, manager, "unknown");

    expect(result).toBeNull();
  });
});

describe("listDealsForUser", () => {
  it("lists every deal for a manager with no contactId filter", async () => {
    const listAllDeals = vi.fn().mockResolvedValue([deal]);
    const listDealsByOwner = vi.fn();
    const listDealsByContact = vi.fn();
    const listDealsByContactAndOwner = vi.fn();

    const result = await listDealsForUser(
      listAllDeals,
      listDealsByOwner,
      listDealsByContact,
      listDealsByContactAndOwner,
      manager,
      undefined,
    );

    expect(result).toEqual([deal]);
    expect(listDealsByOwner).not.toHaveBeenCalled();
    expect(listDealsByContact).not.toHaveBeenCalled();
  });

  it("lists a manager's deals filtered by contactId", async () => {
    const listAllDeals = vi.fn();
    const listDealsByOwner = vi.fn();
    const listDealsByContact = vi.fn().mockResolvedValue([deal]);
    const listDealsByContactAndOwner = vi.fn();

    const result = await listDealsForUser(
      listAllDeals,
      listDealsByOwner,
      listDealsByContact,
      listDealsByContactAndOwner,
      manager,
      "ct1",
    );

    expect(result).toEqual([deal]);
    expect(listDealsByContact).toHaveBeenCalledWith("ct1");
    expect(listAllDeals).not.toHaveBeenCalled();
  });

  it("lists only the sales rep's own deals with no contactId filter", async () => {
    const listAllDeals = vi.fn();
    const listDealsByOwner = vi.fn().mockResolvedValue([deal]);
    const listDealsByContact = vi.fn();
    const listDealsByContactAndOwner = vi.fn();

    const result = await listDealsForUser(
      listAllDeals,
      listDealsByOwner,
      listDealsByContact,
      listDealsByContactAndOwner,
      sales,
      undefined,
    );

    expect(result).toEqual([deal]);
    expect(listDealsByOwner).toHaveBeenCalledWith("sales-1");
    expect(listAllDeals).not.toHaveBeenCalled();
  });

  it("lists a sales rep's deals filtered by contactId, bounded by ownership", async () => {
    const listAllDeals = vi.fn();
    const listDealsByOwner = vi.fn();
    const listDealsByContact = vi.fn();
    const listDealsByContactAndOwner = vi.fn().mockResolvedValue([deal]);

    const result = await listDealsForUser(
      listAllDeals,
      listDealsByOwner,
      listDealsByContact,
      listDealsByContactAndOwner,
      sales,
      "ct1",
    );

    expect(result).toEqual([deal]);
    expect(listDealsByContactAndOwner).toHaveBeenCalledWith("ct1", "sales-1");
    expect(listDealsByContact).not.toHaveBeenCalled();
  });
});

describe("updateDealForUser", () => {
  it("updates the deal when the sales rep owns it, without touching closedAt when stage is unchanged", async () => {
    const findDealById = vi.fn().mockResolvedValue(deal);
    const updated = { ...deal, title: "Bigger Deal" };
    const updateDeal = vi.fn().mockResolvedValue(updated);
    const createAuditLogEntry = vi.fn();

    const result = await updateDealForUser(
      findDealById,
      updateDeal,
      createAuditLogEntry,
      sales,
      "d1",
      { title: "Bigger Deal" },
    );

    expect(result).toEqual(updated);
    expect(updateDeal).toHaveBeenCalledWith("d1", { title: "Bigger Deal" });
  });

  it("records an audit log entry for the updated deal", async () => {
    const findDealById = vi.fn().mockResolvedValue(deal);
    const updateDeal = vi.fn().mockResolvedValue(deal);
    const createAuditLogEntry = vi.fn();

    await updateDealForUser(
      findDealById,
      updateDeal,
      createAuditLogEntry,
      sales,
      "d1",
      { title: "Bigger Deal" },
    );

    expect(createAuditLogEntry).toHaveBeenCalledWith({
      actorId: "sales-1",
      action: "UPDATE",
      entityType: "DEAL",
      entityId: "d1",
    });
  });

  it("returns null and does not call updateDeal for a sales rep who does not own it", async () => {
    const findDealById = vi.fn().mockResolvedValue(deal);
    const updateDeal = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await updateDealForUser(
      findDealById,
      updateDeal,
      createAuditLogEntry,
      otherSales,
      "d1",
      { title: "Nope" },
    );

    expect(result).toBeNull();
    expect(updateDeal).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("returns null when the deal does not exist", async () => {
    const findDealById = vi.fn().mockResolvedValue(null);
    const updateDeal = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await updateDealForUser(
      findDealById,
      updateDeal,
      createAuditLogEntry,
      manager,
      "missing",
      { title: "Nope" },
    );

    expect(result).toBeNull();
    expect(updateDeal).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("sets closedAt when the stage moves from OPEN to WON", async () => {
    const findDealById = vi.fn().mockResolvedValue(deal);
    const updateDeal = vi.fn().mockResolvedValue({ ...deal, stage: "WON" });
    const createAuditLogEntry = vi.fn();

    await updateDealForUser(
      findDealById,
      updateDeal,
      createAuditLogEntry,
      sales,
      "d1",
      { stage: "WON" },
    );

    expect(updateDeal).toHaveBeenCalledTimes(1);
    const [id, patch] = updateDeal.mock.calls[0] as [string, UpdateDealInput];
    expect(id).toBe("d1");
    expect(patch.stage).toBe("WON");
    expect(patch.closedAt).toBeInstanceOf(Date);
  });

  it("clears closedAt when the stage moves back to OPEN", async () => {
    const closedDeal = { ...deal, stage: "WON" as const, closedAt: new Date() };
    const findDealById = vi.fn().mockResolvedValue(closedDeal);
    const updateDeal = vi
      .fn()
      .mockResolvedValue({ ...closedDeal, stage: "OPEN", closedAt: null });
    const createAuditLogEntry = vi.fn();

    await updateDealForUser(
      findDealById,
      updateDeal,
      createAuditLogEntry,
      sales,
      "d1",
      { stage: "OPEN" },
    );

    expect(updateDeal).toHaveBeenCalledWith("d1", {
      stage: "OPEN",
      closedAt: null,
    });
  });

  it("does not touch closedAt when the stage is set to its current value", async () => {
    const wonDeal = { ...deal, stage: "WON" as const, closedAt: new Date() };
    const findDealById = vi.fn().mockResolvedValue(wonDeal);
    const updateDeal = vi.fn().mockResolvedValue(wonDeal);
    const createAuditLogEntry = vi.fn();

    await updateDealForUser(
      findDealById,
      updateDeal,
      createAuditLogEntry,
      sales,
      "d1",
      { stage: "WON" },
    );

    expect(updateDeal).toHaveBeenCalledWith("d1", { stage: "WON" });
  });
});

describe("deleteDealForUser", () => {
  it("deletes the deal when the sales rep owns it", async () => {
    const findDealById = vi.fn().mockResolvedValue(deal);
    const deleteDeal = vi.fn().mockResolvedValue(undefined);
    const createAuditLogEntry = vi.fn();

    const result = await deleteDealForUser(
      findDealById,
      deleteDeal,
      createAuditLogEntry,
      sales,
      "d1",
    );

    expect(result).toEqual({ status: "ok" });
    expect(deleteDeal).toHaveBeenCalledWith("d1");
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      actorId: "sales-1",
      action: "DELETE",
      entityType: "DEAL",
      entityId: "d1",
    });
  });

  it("returns not-found and does not delete for a sales rep who does not own it", async () => {
    const findDealById = vi.fn().mockResolvedValue(deal);
    const deleteDeal = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await deleteDealForUser(
      findDealById,
      deleteDeal,
      createAuditLogEntry,
      otherSales,
      "d1",
    );

    expect(result).toEqual({ status: "not-found" });
    expect(deleteDeal).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("returns not-found when the deal does not exist", async () => {
    const findDealById = vi.fn().mockResolvedValue(null);
    const deleteDeal = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await deleteDealForUser(
      findDealById,
      deleteDeal,
      createAuditLogEntry,
      manager,
      "missing",
    );

    expect(result).toEqual({ status: "not-found" });
    expect(deleteDeal).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });
});
