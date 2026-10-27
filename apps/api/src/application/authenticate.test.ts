import { describe, expect, it, vi } from "vitest";
import { hashPassword } from "../domain/password.js";
import * as password from "../domain/password.js";
import { authenticate } from "./authenticate.js";
import type { UserRecord } from "./user.js";

async function makeUser(plainPassword: string): Promise<UserRecord> {
  return {
    id: "u1",
    email: "a@example.com",
    passwordHash: await hashPassword(plainPassword),
    role: "ADMIN",
  };
}

describe("authenticate", () => {
  it("returns the user without passwordHash when the password matches", async () => {
    const user = await makeUser("correct horse battery staple");
    const findUserByEmail = vi.fn().mockResolvedValue(user);

    const result = await authenticate(
      findUserByEmail,
      user.email,
      "correct horse battery staple",
    );

    expect(result).toEqual({ id: "u1", email: "a@example.com", role: "ADMIN" });
  });

  it("returns null when the password does not match", async () => {
    const user = await makeUser("correct horse battery staple");
    const findUserByEmail = vi.fn().mockResolvedValue(user);

    const result = await authenticate(
      findUserByEmail,
      user.email,
      "wrong password",
    );

    expect(result).toBeNull();
  });

  it("returns null when the email is not found, after still hashing against a dummy value", async () => {
    const findUserByEmail = vi.fn().mockResolvedValue(null);
    const verifySpy = vi.spyOn(password, "verifyPassword");

    const result = await authenticate(
      findUserByEmail,
      "nobody@example.com",
      "whatever",
    );

    expect(result).toBeNull();
    expect(verifySpy).toHaveBeenCalled();
  });
});
