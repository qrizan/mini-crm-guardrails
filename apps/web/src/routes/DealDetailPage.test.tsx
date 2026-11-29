import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useSearchParams } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DealDetailPage } from "./DealDetailPage";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

function DealListStub() {
  const [params] = useSearchParams();
  return <p>Deal list for contact {params.get("contactId")}</p>;
}

function renderPage(id = "1") {
  return render(
    <MemoryRouter initialEntries={[`/deals/${id}`]}>
      <Routes>
        <Route path="/deals" element={<DealListStub />} />
        <Route path="/deals/:id" element={<DealDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

const deal = {
  id: "1",
  title: "Big Deal",
  value: 1500,
  stage: "OPEN",
  contactId: "42",
  ownerId: "owner-1",
  notes: "VIP",
  closedAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("DealDetailPage", () => {
  it("shows the deal's fields once loaded", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(200, deal));

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Big Deal" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Value: 1500")).toBeInTheDocument();
    expect(screen.getByText("Stage: OPEN")).toBeInTheDocument();
    expect(screen.getByText("Notes: VIP")).toBeInTheDocument();
    expect(screen.getByText("Contact: 42")).toBeInTheDocument();
    expect(screen.getByText("Closed at: —")).toBeInTheDocument();
  });

  it("shows the closed timestamp for a closed deal", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(200, {
        ...deal,
        stage: "WON",
        closedAt: "2026-02-01T00:00:00.000Z",
      }),
    );

    renderPage();

    expect(
      await screen.findByText("Closed at: 2026-02-01T00:00:00.000Z"),
    ).toBeInTheDocument();
  });

  it("shows 'Deal not found.' on a 404", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(404, { error: "not found" }),
    );

    renderPage("999");

    expect(await screen.findByText("Deal not found.")).toBeInTheDocument();
  });

  it("switches to an editable form pre-filled with the current values", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(200, deal));

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Big Deal" });

    await user.click(screen.getByRole("button", { name: "Edit" }));

    expect(screen.getByLabelText("Title")).toHaveValue("Big Deal");
    expect(screen.getByLabelText("Value")).toHaveValue(1500);
    expect(screen.getByLabelText("Stage")).toHaveValue("OPEN");
    expect(screen.getByLabelText("Notes")).toHaveValue("VIP");
    expect(screen.queryByLabelText("Contact")).not.toBeInTheDocument();
  });

  it("saves the edited values and returns to the read view", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(jsonResponse(200, deal)));

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Big Deal" });
    await user.click(screen.getByRole("button", { name: "Edit" }));

    fetchMock.mockImplementation(() =>
      Promise.resolve(jsonResponse(200, { ...deal, title: "Bigger Deal" })),
    );

    await user.clear(screen.getByLabelText("Title"));
    await user.type(screen.getByLabelText("Title"), "Bigger Deal");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByRole("heading", { name: "Bigger Deal" }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/deals/1",
      expect.objectContaining({ method: "PATCH" }),
    );
  });

  it("deletes the deal after confirmation and navigates to its contact's deal list", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(200, deal))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Big Deal" });

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(
      await screen.findByText("Deal list for contact 42"),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/deals/1",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("does not delete when the confirmation is cancelled", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse(200, deal));

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Big Deal" });

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("shows the backend's error when delete fails", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(200, deal))
      .mockResolvedValueOnce(jsonResponse(404, { error: "not found" }));

    renderPage();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Big Deal" });

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("not found");
  });
});
