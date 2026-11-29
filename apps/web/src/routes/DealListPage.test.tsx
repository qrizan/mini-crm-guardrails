import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DealListPage } from "./DealListPage";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

function renderPage(initialEntry = "/deals") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <DealListPage />
    </MemoryRouter>,
  );
}

describe("DealListPage", () => {
  it("renders every deal it is given, each linking to its detail page", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(200, [
        { id: "1", title: "Big Deal" },
        { id: "2", title: "Small Deal" },
      ]),
    );

    renderPage();

    expect(
      await screen.findByRole("link", { name: "Big Deal" }),
    ).toHaveAttribute("href", "/deals/1");
    expect(screen.getByRole("link", { name: "Small Deal" })).toHaveAttribute(
      "href",
      "/deals/2",
    );
  });

  it("requests the contactId filter from the query string", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse(200, []));

    renderPage("/deals?contactId=42");

    await screen.findByText("New deal");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/deals?contactId=42",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("links to the create-deal page, carrying the contactId filter", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(200, []));

    renderPage("/deals?contactId=42");

    expect(
      await screen.findByRole("link", { name: "New deal" }),
    ).toHaveAttribute("href", "/deals/new?contactId=42");
  });

  it("shows an error message when the request fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(403, { error: "forbidden" }),
    );

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("forbidden");
  });
});
