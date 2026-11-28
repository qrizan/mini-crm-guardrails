import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CurrentUserProvider, useCurrentUser } from "./CurrentUserContext";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("CurrentUserProvider", () => {
  it("starts loading, then becomes ready with the signed-in user", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(200, { id: "1", email: "a@b.com", role: "ADMIN" }),
    );

    const { result } = renderHook(() => useCurrentUser(), {
      wrapper: CurrentUserProvider,
    });

    expect(result.current.status).toBe("loading");

    await waitFor(() => expect(result.current.status).toBe("ready"));

    expect(result.current.user).toEqual({
      id: "1",
      email: "a@b.com",
      role: "ADMIN",
    });
  });

  it("becomes ready with no user when the session check fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(401, { error: "not signed in" }),
    );

    const { result } = renderHook(() => useCurrentUser(), {
      wrapper: CurrentUserProvider,
    });

    await waitFor(() => expect(result.current.status).toBe("ready"));

    expect(result.current.user).toBeNull();
  });

  it("login sets the current user from the login response", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(401, { error: "not signed in" }));

    const { result } = renderHook(() => useCurrentUser(), {
      wrapper: CurrentUserProvider,
    });
    await waitFor(() => expect(result.current.status).toBe("ready"));

    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, { id: "1", email: "a@b.com", role: "ADMIN" }),
    );

    await act(() => result.current.login("a@b.com", "secret"));

    expect(result.current.user).toEqual({
      id: "1",
      email: "a@b.com",
      role: "ADMIN",
    });
  });

  it("logout clears the current user even when the API call fails", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        jsonResponse(200, { id: "1", email: "a@b.com", role: "ADMIN" }),
      );

    const { result } = renderHook(() => useCurrentUser(), {
      wrapper: CurrentUserProvider,
    });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.user).not.toBeNull();

    fetchMock.mockRejectedValueOnce(new Error("network down"));

    await act(() => result.current.logout());

    expect(result.current.user).toBeNull();
  });

  it("throws when used outside a CurrentUserProvider", () => {
    expect(() => renderHook(() => useCurrentUser())).toThrow(
      "useCurrentUser must be used within a CurrentUserProvider",
    );
  });
});
