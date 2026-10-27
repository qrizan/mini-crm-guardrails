import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password.js";

describe("hashPassword", () => {
  it("produces a different hash each time for the same password", async () => {
    const a = await hashPassword("correct horse battery staple");
    const b = await hashPassword("correct horse battery staple");

    expect(a).not.toBe(b);
  });
});

describe("verifyPassword", () => {
  it("returns true when the password matches the hash", async () => {
    const hash = await hashPassword("correct horse battery staple");

    await expect(
      verifyPassword("correct horse battery staple", hash),
    ).resolves.toBe(true);
  });

  it("returns false when the password does not match the hash", async () => {
    const hash = await hashPassword("correct horse battery staple");

    await expect(verifyPassword("wrong password", hash)).resolves.toBe(false);
  });

  it.each([
    ["empty", ""],
    ["no separator", "notahash"],
    ["missing key half", "deadbeef:"],
    ["missing salt half", ":deadbeef"],
    ["not hex", "zz:zz"],
  ])(
    "returns false, not throw, for a malformed stored hash (%s)",
    async (_case, stored) => {
      await expect(verifyPassword("any password", stored)).resolves.toBe(false);
    },
  );
});
