import { describe, expect, it, vi } from "vitest";
import { resolveCurrentUser } from "./currentUser.js";
import type { UserRecord } from "./user.js";

const user: UserRecord = {
  id: "u1",
  email: "a@example.com",
  passwordHash: "irrelevant-here",
  role: "MANAGER",
};

describe("resolveCurrentUser", () => {
  it("returns the user without passwordHash when the id resolves", async () => {
    const findUserById = vi.fn().mockResolvedValue(user);

    const result = await resolveCurrentUser(findUserById, "u1");

    expect(result).toEqual({
      id: "u1",
      email: "a@example.com",
      role: "MANAGER",
    });
  });

  it("returns null when the id does not resolve to a user", async () => {
    const findUserById = vi.fn().mockResolvedValue(null);

    const result = await resolveCurrentUser(findUserById, "deleted-user-id");

    expect(result).toBeNull();
  });
});
