import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useParams } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CompanyNewPage } from "./CompanyNewPage";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

function CompanyDetailStub() {
  const { id } = useParams<{ id: string }>();
  return <p>Company detail {id}</p>;
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/companies/new"]}>
      <Routes>
        <Route path="/companies/new" element={<CompanyNewPage />} />
        <Route path="/companies/:id" element={<CompanyDetailStub />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("CompanyNewPage", () => {
  it("creates the company and navigates to its detail page", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse(201, { id: "42", name: "Acme" }));

    renderPage();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("Name"), "Acme");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Company detail 42")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/companies",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("shows the backend's error message when creation fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(403, { error: "forbidden" }),
    );

    renderPage();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("Name"), "Acme");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("forbidden");
  });
});
