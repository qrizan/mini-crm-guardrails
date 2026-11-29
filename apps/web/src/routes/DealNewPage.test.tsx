import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useParams } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DealNewPage } from "./DealNewPage";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

function DealDetailStub() {
  const { id } = useParams<{ id: string }>();
  return <p>Deal detail {id}</p>;
}

function renderPage(initialEntry = "/deals/new?contactId=42") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/deals/new" element={<DealNewPage />} />
        <Route path="/deals/:id" element={<DealDetailStub />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("DealNewPage", () => {
  it("shows an error instead of a form when contactId is missing", () => {
    renderPage("/deals/new");

    expect(screen.getByRole("alert")).toHaveTextContent("Missing contact.");
    expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
  });

  it("shows the contact's name as context once loaded", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(200, { id: "42", name: "Jane Doe" }),
    );

    renderPage();

    expect(
      await screen.findByText("New deal for Jane Doe"),
    ).toBeInTheDocument();
  });

  it("shows the backend's error when the contact can't be loaded", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(404, { error: "not found" }),
    );

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("not found");
    expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
  });

  it("creates the deal with the contactId and navigates to its detail page", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(200, { id: "42", name: "Jane Doe" }))
      .mockResolvedValueOnce(jsonResponse(201, { id: "7", title: "Big Deal" }));

    renderPage();
    const user = userEvent.setup();
    await screen.findByText("New deal for Jane Doe");

    await user.type(screen.getByLabelText("Title"), "Big Deal");
    await user.clear(screen.getByLabelText("Value"));
    await user.type(screen.getByLabelText("Value"), "1500");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Deal detail 7")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/deals",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          title: "Big Deal",
          value: 1500,
          stage: "OPEN",
          notes: "",
          contactId: "42",
        }),
      }),
    );
  });
});
