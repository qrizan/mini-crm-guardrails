import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { useCurrentUser } from "../auth/CurrentUserContext";
import { RequireGuest } from "./RequireGuest";

vi.mock("../auth/CurrentUserContext", () => ({
  useCurrentUser: vi.fn(),
}));

const mockedUseCurrentUser = vi.mocked(useCurrentUser);

function renderWithRoutes() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/" element={<p>Home</p>} />
        <Route element={<RequireGuest />}>
          <Route path="/login" element={<p>Login page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("RequireGuest", () => {
  it("shows neither screen while loading", () => {
    mockedUseCurrentUser.mockReturnValue({
      status: "loading",
      user: null,
      login: vi.fn(),
      logout: vi.fn(),
    });

    renderWithRoutes();

    expect(screen.queryByText("Home")).not.toBeInTheDocument();
    expect(screen.queryByText("Login page")).not.toBeInTheDocument();
  });

  it("renders the public content when there is no signed-in user", () => {
    mockedUseCurrentUser.mockReturnValue({
      status: "ready",
      user: null,
      login: vi.fn(),
      logout: vi.fn(),
    });

    renderWithRoutes();

    expect(screen.getByText("Login page")).toBeInTheDocument();
  });

  it("redirects to / when already signed in", () => {
    mockedUseCurrentUser.mockReturnValue({
      status: "ready",
      user: { id: "1", email: "a@b.com", role: "ADMIN" },
      login: vi.fn(),
      logout: vi.fn(),
    });

    renderWithRoutes();

    expect(screen.getByText("Home")).toBeInTheDocument();
  });
});
