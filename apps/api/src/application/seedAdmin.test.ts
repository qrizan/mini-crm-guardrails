import { describe, expect, it, vi } from "vitest";
import { verifyPassword } from "../domain/password.js";
import { seedAdmin } from "./seedAdmin.js";
import type { UserRecord } from "./user.js";

function makeDeps(overrides: {
  hasAnyAdmin?: boolean;
  existingUser?: UserRecord | null;
}) {
  const createUser = vi.fn().mockResolvedValue(undefined);
  return {
    hasAnyAdmin: vi.fn().mockResolvedValue(overrides.hasAnyAdmin ?? false),
    findUserByEmail: vi.fn().mockResolvedValue(overrides.existingUser ?? null),
    createUser,
  };
}

describe("seedAdmin", () => {
  it("creates the admin when none exists and the email is free", async () => {
    const deps = makeDeps({});

    const result = await seedAdmin(
      deps,
      "admin@example.com",
      "correct horse battery staple",
    );

    expect(result).toBe("created");
    expect(deps.createUser).toHaveBeenCalledTimes(1);
    const createdWith = deps.createUser.mock.calls[0]?.[0] as {
      email: string;
      passwordHash: string;
    };
    expect(createdWith.email).toBe("admin@example.com");
    await expect(
      verifyPassword("correct horse battery staple", createdWith.passwordHash),
    ).resolves.toBe(true);
  });

  it("skips without creating when an admin already exists", async () => {
    const deps = makeDeps({ hasAnyAdmin: true });

    const result = await seedAdmin(deps, "admin@example.com", "whatever");

    expect(result).toBe("skipped-admin-exists");
    expect(deps.createUser).not.toHaveBeenCalled();
  });

  it("skips without creating when the email is already taken", async () => {
    const existingUser: UserRecord = {
      id: "u1",
      email: "admin@example.com",
      passwordHash: "irrelevant",
      role: "SALES",
    };
    const deps = makeDeps({ existingUser });

    const result = await seedAdmin(deps, "admin@example.com", "whatever");

    expect(result).toBe("skipped-existing-email");
    expect(deps.createUser).not.toHaveBeenCalled();
  });
});
