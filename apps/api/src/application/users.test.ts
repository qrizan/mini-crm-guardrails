import { describe, expect, it, vi } from "vitest";
import { verifyPassword } from "../domain/password.js";
import {
  createUserByAdmin,
  getUser,
  listUsers,
  updateUserRoleByAdmin,
} from "./users.js";
import type { PublicUser, UserRecord } from "./user.js";

const admin: PublicUser = {
  id: "admin-1",
  email: "admin@example.com",
  role: "ADMIN",
};

const sales: UserRecord = {
  id: "sales-1",
  email: "sales@example.com",
  passwordHash: "irrelevant",
  role: "SALES",
};

describe("createUserByAdmin", () => {
  it("creates the user with a hashed password and returns its public shape", async () => {
    const findUserByEmail = vi.fn().mockResolvedValue(null);
    const createUser = vi.fn().mockResolvedValue(sales);
    const createAuditLogEntry = vi.fn();

    const result = await createUserByAdmin(
      findUserByEmail,
      createUser,
      createAuditLogEntry,
      admin,
      { email: "sales@example.com", password: "correct horse", role: "SALES" },
    );

    expect(result).toEqual({
      status: "ok",
      user: { id: "sales-1", email: "sales@example.com", role: "SALES" },
    });
    const createdWith = createUser.mock.calls[0]?.[0] as {
      email: string;
      passwordHash: string;
      role: string;
    };
    expect(createdWith.email).toBe("sales@example.com");
    expect(createdWith.role).toBe("SALES");
    await expect(
      verifyPassword("correct horse", createdWith.passwordHash),
    ).resolves.toBe(true);
  });

  it("records an audit log entry for the created user", async () => {
    const findUserByEmail = vi.fn().mockResolvedValue(null);
    const createUser = vi.fn().mockResolvedValue(sales);
    const createAuditLogEntry = vi.fn();

    await createUserByAdmin(
      findUserByEmail,
      createUser,
      createAuditLogEntry,
      admin,
      { email: "sales@example.com", password: "correct horse", role: "SALES" },
    );

    expect(createAuditLogEntry).toHaveBeenCalledWith({
      actorId: "admin-1",
      action: "CREATE",
      entityType: "USER",
      entityId: "sales-1",
    });
  });

  it("returns email-taken and does not create or log when the email is already used", async () => {
    const findUserByEmail = vi.fn().mockResolvedValue(sales);
    const createUser = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await createUserByAdmin(
      findUserByEmail,
      createUser,
      createAuditLogEntry,
      admin,
      { email: "sales@example.com", password: "whatever", role: "SALES" },
    );

    expect(result).toEqual({ status: "email-taken" });
    expect(createUser).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });
});

describe("getUser", () => {
  it("returns the user's public shape", async () => {
    const findUserById = vi.fn().mockResolvedValue(sales);

    const result = await getUser(findUserById, "sales-1");

    expect(result).toEqual({
      id: "sales-1",
      email: "sales@example.com",
      role: "SALES",
    });
  });

  it("returns null when the user does not exist", async () => {
    const findUserById = vi.fn().mockResolvedValue(null);

    const result = await getUser(findUserById, "missing");

    expect(result).toBeNull();
  });
});

describe("listUsers", () => {
  it("returns every user in its public shape", async () => {
    const listAllUsers = vi.fn().mockResolvedValue([sales]);

    const result = await listUsers(listAllUsers);

    expect(result).toEqual([
      { id: "sales-1", email: "sales@example.com", role: "SALES" },
    ]);
  });
});

describe("updateUserRoleByAdmin", () => {
  it("updates the role and returns the updated public shape", async () => {
    const findUserById = vi.fn().mockResolvedValue(sales);
    const updated = { ...sales, role: "MANAGER" as const };
    const updateUserRole = vi.fn().mockResolvedValue(updated);
    const createAuditLogEntry = vi.fn();

    const result = await updateUserRoleByAdmin(
      findUserById,
      updateUserRole,
      createAuditLogEntry,
      admin,
      "sales-1",
      "MANAGER",
    );

    expect(result).toEqual({
      status: "ok",
      user: { id: "sales-1", email: "sales@example.com", role: "MANAGER" },
    });
    expect(updateUserRole).toHaveBeenCalledWith("sales-1", "MANAGER");
  });

  it("records an audit log entry when the role actually changes", async () => {
    const findUserById = vi.fn().mockResolvedValue(sales);
    const updated = { ...sales, role: "MANAGER" as const };
    const updateUserRole = vi.fn().mockResolvedValue(updated);
    const createAuditLogEntry = vi.fn();

    await updateUserRoleByAdmin(
      findUserById,
      updateUserRole,
      createAuditLogEntry,
      admin,
      "sales-1",
      "MANAGER",
    );

    expect(createAuditLogEntry).toHaveBeenCalledWith({
      actorId: "admin-1",
      action: "UPDATE",
      entityType: "USER",
      entityId: "sales-1",
    });
  });

  it("does not call updateUserRole or log when the role is unchanged", async () => {
    const findUserById = vi.fn().mockResolvedValue(sales);
    const updateUserRole = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await updateUserRoleByAdmin(
      findUserById,
      updateUserRole,
      createAuditLogEntry,
      admin,
      "sales-1",
      "SALES",
    );

    expect(result).toEqual({
      status: "ok",
      user: { id: "sales-1", email: "sales@example.com", role: "SALES" },
    });
    expect(updateUserRole).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("returns not-found and does not log when the target id does not exist", async () => {
    const findUserById = vi.fn().mockResolvedValue(null);
    const updateUserRole = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await updateUserRoleByAdmin(
      findUserById,
      updateUserRole,
      createAuditLogEntry,
      admin,
      "missing",
      "MANAGER",
    );

    expect(result).toEqual({ status: "not-found" });
    expect(updateUserRole).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it("returns self and does not look up or log when the target is the current user", async () => {
    const findUserById = vi.fn();
    const updateUserRole = vi.fn();
    const createAuditLogEntry = vi.fn();

    const result = await updateUserRoleByAdmin(
      findUserById,
      updateUserRole,
      createAuditLogEntry,
      admin,
      "admin-1",
      "MANAGER",
    );

    expect(result).toEqual({ status: "self" });
    expect(findUserById).not.toHaveBeenCalled();
    expect(updateUserRole).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });
});
