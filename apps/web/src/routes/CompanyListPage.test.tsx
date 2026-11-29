import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CompanyListPage } from "./CompanyListPage";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/companies"]}>
      <CompanyListPage />
    </MemoryRouter>,
  );
}

describe("CompanyListPage", () => {
  it("renders every company it is given, each linking to its detail page", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(200, [
        { id: "1", name: "Acme" },
        { id: "2", name: "Globex" },
      ]),
    );

    renderPage();

    expect(await screen.findByRole("link", { name: "Acme" })).toHaveAttribute(
      "href",
      "/companies/1",
    );
    expect(screen.getByRole("link", { name: "Globex" })).toHaveAttribute(
      "href",
      "/companies/2",
    );
  });

  it("links to the create-company page", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(200, []));

    renderPage();

    expect(
      await screen.findByRole("link", { name: "New company" }),
    ).toHaveAttribute("href", "/companies/new");
  });

  it("shows an error message when the request fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(403, { error: "forbidden" }),
    );

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("forbidden");
  });
});
