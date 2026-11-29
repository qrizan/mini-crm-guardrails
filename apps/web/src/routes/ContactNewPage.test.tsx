import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useParams } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContactNewPage } from "./ContactNewPage";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

function ContactDetailStub() {
  const { id } = useParams<{ id: string }>();
  return <p>Contact detail {id}</p>;
}

function renderPage(initialEntry = "/contacts/new?companyId=42") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/contacts/new" element={<ContactNewPage />} />
        <Route path="/contacts/:id" element={<ContactDetailStub />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ContactNewPage", () => {
  it("shows an error instead of a form when companyId is missing", () => {
    renderPage("/contacts/new");

    expect(screen.getByRole("alert")).toHaveTextContent("Missing company.");
    expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();
  });

  it("shows the company's name as context once loaded", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(200, { id: "42", name: "Acme" }),
    );

    renderPage();

    expect(await screen.findByText("New contact for Acme")).toBeInTheDocument();
  });

  it("shows the backend's error when the company can't be loaded", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(404, { error: "not found" }),
    );

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("not found");
    expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();
  });

  it("creates the contact with the companyId and navigates to its detail page", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(200, { id: "42", name: "Acme" }))
      .mockResolvedValueOnce(jsonResponse(201, { id: "7", name: "Jane Doe" }));

    renderPage();
    const user = userEvent.setup();
    await screen.findByText("New contact for Acme");

    await user.type(screen.getByLabelText("Name"), "Jane Doe");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Contact detail 7")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/contacts",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          name: "Jane Doe",
          email: "",
          phone: "",
          title: "",
          notes: "",
          companyId: "42",
        }),
      }),
    );
  });
});
