import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CompanyDetailPage } from "./CompanyDetailPage";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

function CompanyListStub() {
  return <p>Company list</p>;
}

function renderPage(id = "1") {
  return render(
    <MemoryRouter initialEntries={[`/companies/${id}`]}>
      <Routes>
        <Route path="/companies" element={<CompanyListStub />} />
        <Route path="/companies/:id" element={<CompanyDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

const company = {
  id: "1",
  name: "Acme",
  website: "acme.test",
  notes: "VIP",
  ownerId: "owner-1",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("CompanyDetailPage", () => {
  it("shows the company's fields once loaded", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(200, company));

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Acme" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Website: acme.test")).toBeInTheDocument();
    expect(screen.getByText("Notes: VIP")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Contacts" })).toHaveAttribute(
      "href",
      "/contacts?companyId=1",
    );
    expect(screen.getByRole("link", { name: "New contact" })).toHaveAttribute(
      "href",
      "/contacts/new?companyId=1",
    );
  });

  it("shows 'Company not found.' on a 404", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(404, { error: "not found" }),
    );

    renderPage("999");

    expect(await screen.findByText("Company not found.")).toBeInTheDocument();
  });

  it("switches to an editable form pre-filled with the current values", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(200, company));

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Acme" });

    await user.click(screen.getByRole("button", { name: "Edit" }));

    expect(screen.getByLabelText("Name")).toHaveValue("Acme");
    expect(screen.getByLabelText("Website")).toHaveValue("acme.test");
    expect(screen.getByLabelText("Notes")).toHaveValue("VIP");
  });

  it("saves the edited values and returns to the read view", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(jsonResponse(200, company)));

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Acme" });
    await user.click(screen.getByRole("button", { name: "Edit" }));

    fetchMock.mockImplementation(() =>
      Promise.resolve(jsonResponse(200, { ...company, name: "Acme Corp" })),
    );

    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Acme Corp");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByRole("heading", { name: "Acme Corp" }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/companies/1",
      expect.objectContaining({ method: "PATCH" }),
    );
  });

  it("deletes the company after confirmation and navigates to the company list", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(200, company))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Acme" });

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("Company list")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/companies/1",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("does not delete when the confirmation is cancelled", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse(200, company));

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Acme" });

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "Acme" })).toBeInTheDocument();
  });

  it("shows the backend's error when delete fails, e.g. active contacts", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(200, company))
      .mockResolvedValueOnce(
        jsonResponse(409, { error: "company has active contacts" }),
      );

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Acme" });

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "company has active contacts",
    );
    expect(screen.getByRole("heading", { name: "Acme" })).toBeInTheDocument();
  });
});
