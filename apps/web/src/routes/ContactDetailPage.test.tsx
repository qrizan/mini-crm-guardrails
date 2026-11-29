import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useSearchParams } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContactDetailPage } from "./ContactDetailPage";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

function ContactListStub() {
  const [params] = useSearchParams();
  return <p>Contact list for company {params.get("companyId")}</p>;
}

function renderPage(id = "1") {
  return render(
    <MemoryRouter initialEntries={[`/contacts/${id}`]}>
      <Routes>
        <Route path="/contacts" element={<ContactListStub />} />
        <Route path="/contacts/:id" element={<ContactDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

const contact = {
  id: "1",
  name: "Jane Doe",
  email: "jane@acme.test",
  phone: "555-0100",
  title: "CTO",
  notes: "VIP",
  companyId: "42",
  ownerId: "owner-1",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("ContactDetailPage", () => {
  it("shows the contact's fields once loaded", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(200, contact));

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Jane Doe" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Email: jane@acme.test")).toBeInTheDocument();
    expect(screen.getByText("Phone: 555-0100")).toBeInTheDocument();
    expect(screen.getByText("Title: CTO")).toBeInTheDocument();
    expect(screen.getByText("Notes: VIP")).toBeInTheDocument();
    expect(screen.getByText("Company: 42")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Deals" })).toHaveAttribute(
      "href",
      "/deals?contactId=1",
    );
    expect(screen.getByRole("link", { name: "New deal" })).toHaveAttribute(
      "href",
      "/deals/new?contactId=1",
    );
  });

  it("shows 'Contact not found.' on a 404", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(404, { error: "not found" }),
    );

    renderPage("999");

    expect(await screen.findByText("Contact not found.")).toBeInTheDocument();
  });

  it("switches to an editable form pre-filled with the current values", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(200, contact));

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Jane Doe" });

    await user.click(screen.getByRole("button", { name: "Edit" }));

    expect(screen.getByLabelText("Name")).toHaveValue("Jane Doe");
    expect(screen.getByLabelText("Email")).toHaveValue("jane@acme.test");
    expect(screen.getByLabelText("Phone")).toHaveValue("555-0100");
    expect(screen.getByLabelText("Title")).toHaveValue("CTO");
    expect(screen.getByLabelText("Notes")).toHaveValue("VIP");
    expect(screen.queryByLabelText("Company")).not.toBeInTheDocument();
  });

  it("saves the edited values and returns to the read view", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(jsonResponse(200, contact)));

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Jane Doe" });
    await user.click(screen.getByRole("button", { name: "Edit" }));

    fetchMock.mockImplementation(() =>
      Promise.resolve(jsonResponse(200, { ...contact, name: "Jane Smith" })),
    );

    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Jane Smith");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByRole("heading", { name: "Jane Smith" }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/contacts/1",
      expect.objectContaining({ method: "PATCH" }),
    );
  });

  it("deletes the contact after confirmation and navigates to its company's contact list", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(200, contact))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Jane Doe" });

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(
      await screen.findByText("Contact list for company 42"),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/contacts/1",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("does not delete when the confirmation is cancelled", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse(200, contact));

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Jane Doe" });

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("shows the backend's error when delete fails, e.g. active deals", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(200, contact))
      .mockResolvedValueOnce(
        jsonResponse(409, { error: "contact has active deals" }),
      );

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Jane Doe" });

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "contact has active deals",
    );
  });
});
