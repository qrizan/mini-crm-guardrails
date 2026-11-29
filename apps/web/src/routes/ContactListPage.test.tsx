import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContactListPage } from "./ContactListPage";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

function renderPage(initialEntry = "/contacts") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ContactListPage />
    </MemoryRouter>,
  );
}

describe("ContactListPage", () => {
  it("renders every contact it is given, each linking to its detail page", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(200, [
        { id: "1", name: "Jane Doe" },
        { id: "2", name: "John Smith" },
      ]),
    );

    renderPage();

    expect(
      await screen.findByRole("link", { name: "Jane Doe" }),
    ).toHaveAttribute("href", "/contacts/1");
    expect(screen.getByRole("link", { name: "John Smith" })).toHaveAttribute(
      "href",
      "/contacts/2",
    );
  });

  it("requests the companyId filter from the query string", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse(200, []));

    renderPage("/contacts?companyId=42");

    await screen.findByText("New contact");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/contacts?companyId=42",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("links to the create-contact page, carrying the companyId filter", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(200, []));

    renderPage("/contacts?companyId=42");

    expect(
      await screen.findByRole("link", { name: "New contact" }),
    ).toHaveAttribute("href", "/contacts/new?companyId=42");
  });

  it("shows an error message when the request fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(403, { error: "forbidden" }),
    );

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("forbidden");
  });
});
