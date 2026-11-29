import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCurrentUser } from "../auth/CurrentUserContext";
import { UserDetailPage } from "./UserDetailPage";

vi.mock("../auth/CurrentUserContext", () => ({
  useCurrentUser: vi.fn(),
}));

const mockedUseCurrentUser = vi.mocked(useCurrentUser);

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

function renderPage(id = "2") {
  return render(
    <MemoryRouter initialEntries={[`/users/${id}`]}>
      <Routes>
        <Route path="/users/:id" element={<UserDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function asCurrentUser(id: string) {
  mockedUseCurrentUser.mockReturnValue({
    status: "ready",
    user: { id, email: "me@acme.test", role: "ADMIN" },
    login: vi.fn(),
    logout: vi.fn(),
  });
}

const user = { id: "2", email: "jane@acme.test", role: "SALES" };

describe("UserDetailPage", () => {
  it("shows the user's email and role once loaded", async () => {
    asCurrentUser("1");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(200, user));

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "jane@acme.test" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Role: SALES")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  });

  it("shows 'User not found.' on a 404", async () => {
    asCurrentUser("1");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(404, { error: "not found" }),
    );

    renderPage("999");

    expect(await screen.findByText("User not found.")).toBeInTheDocument();
  });

  it("hides the Edit button when viewing your own user", async () => {
    asCurrentUser("2");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(200, user));

    renderPage();

    await screen.findByRole("heading", { name: "jane@acme.test" });
    expect(
      screen.queryByRole("button", { name: "Edit" }),
    ).not.toBeInTheDocument();
  });

  it("switches to an editable role form pre-filled with the current role", async () => {
    asCurrentUser("1");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(200, user));

    renderPage();
    const testUser = userEvent.setup();
    await screen.findByRole("heading", { name: "jane@acme.test" });

    await testUser.click(screen.getByRole("button", { name: "Edit" }));

    expect(screen.getByLabelText("Role")).toHaveValue("SALES");
  });

  it("saves the edited role and returns to the read view", async () => {
    asCurrentUser("1");
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(jsonResponse(200, user)));

    renderPage();
    const testUser = userEvent.setup();
    await screen.findByRole("heading", { name: "jane@acme.test" });
    await testUser.click(screen.getByRole("button", { name: "Edit" }));

    fetchMock.mockImplementation(() =>
      Promise.resolve(jsonResponse(200, { ...user, role: "MANAGER" })),
    );

    await testUser.selectOptions(screen.getByLabelText("Role"), "MANAGER");
    await testUser.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Role: MANAGER")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/users/2",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ role: "MANAGER" }),
      }),
    );
  });
});
