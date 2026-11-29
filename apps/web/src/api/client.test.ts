import { describe, expect, it, vi } from "vitest";
import { ApiError, apiDelete, apiGet, apiPatch, apiPost } from "./client";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("apiGet", () => {
  it("requests the given path under /api with credentials included", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse(200, { id: "1" }));

    await apiGet("/auth/me");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/me",
      expect.objectContaining({ credentials: "include", method: "GET" }),
    );
  });

  it("resolves with the parsed JSON body on success", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(200, { id: "1", email: "a@b.com", role: "ADMIN" }),
    );

    const result = await apiGet<{ id: string }>("/auth/me");

    expect(result).toEqual({ id: "1", email: "a@b.com", role: "ADMIN" });
  });

  it("throws an ApiError using the app's { error } message on failure", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      Promise.resolve(
        jsonResponse(401, { error: "invalid email or password" }),
      ),
    );

    await expect(apiGet("/auth/me")).rejects.toBeInstanceOf(ApiError);
    await expect(apiGet("/auth/me")).rejects.toMatchObject({
      status: 401,
      message: "invalid email or password",
    });
  });

  it("falls back to Fastify's { message } shape when there is no { error }", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(400, { statusCode: 400, message: "body must be object" }),
    );

    await expect(apiGet("/companies")).rejects.toMatchObject({
      status: 400,
      message: "body must be object",
    });
  });

  it("falls back to a generic message when the body has neither", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 500 }),
    );

    await expect(apiGet("/companies")).rejects.toMatchObject({
      status: 500,
      message: "Request failed with status 500",
    });
  });
});

describe("apiPost", () => {
  it("sends the body as JSON with a matching content type", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse(200, { id: "1" }));

    await apiPost("/auth/login", { email: "a@b.com", password: "secret" });

    expect(fetchMock).toHaveBeenCalledWith("/api/auth/login", {
      method: "POST",
      credentials: "include",
      body: JSON.stringify({ email: "a@b.com", password: "secret" }),
      headers: { "Content-Type": "application/json" },
    });
  });

  it("sends no body when none is given", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 200 }));

    await apiPost("/auth/logout");

    expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", {
      method: "POST",
      credentials: "include",
      body: undefined,
      headers: {},
    });
  });

  it("returns undefined for a response with no body", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 200 }),
    );

    await expect(apiPost("/auth/logout")).resolves.toBeUndefined();
  });
});

describe("apiPatch", () => {
  it("sends the body as JSON with the PATCH method", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse(200, { id: "1" }));

    await apiPatch("/companies/1", { name: "New name" });

    expect(fetchMock).toHaveBeenCalledWith("/api/companies/1", {
      method: "PATCH",
      credentials: "include",
      body: JSON.stringify({ name: "New name" }),
      headers: { "Content-Type": "application/json" },
    });
  });

  it("resolves with the parsed JSON body on success", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(200, { id: "1", name: "New name" }),
    );

    const result = await apiPatch<{ id: string; name: string }>(
      "/companies/1",
      { name: "New name" },
    );

    expect(result).toEqual({ id: "1", name: "New name" });
  });

  it("throws an ApiError on failure", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(404, { error: "not found" }),
    );

    await expect(
      apiPatch("/companies/1", { name: "New name" }),
    ).rejects.toBeInstanceOf(ApiError);
  });
});

describe("apiDelete", () => {
  it("sends the DELETE method with no body", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 204 }));

    await apiDelete("/companies/1");

    expect(fetchMock).toHaveBeenCalledWith("/api/companies/1", {
      method: "DELETE",
      credentials: "include",
      headers: {},
    });
  });

  it("resolves with undefined on a 204 with no body", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    await expect(apiDelete("/companies/1")).resolves.toBeUndefined();
  });

  it("throws an ApiError on failure, e.g. a 409 with active children", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(409, { error: "company has active contacts" }),
    );

    await expect(apiDelete("/companies/1")).rejects.toMatchObject({
      status: 409,
      message: "company has active contacts",
    });
  });
});
