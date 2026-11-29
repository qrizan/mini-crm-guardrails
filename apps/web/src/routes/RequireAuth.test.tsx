import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { useCurrentUser } from "../auth/CurrentUserContext";
import { RequireAuth } from "./RequireAuth";

vi.mock("../auth/CurrentUserContext", () => ({
  useCurrentUser: vi.fn(),
}));

const mockedUseCurrentUser = vi.mocked(useCurrentUser);

function renderWithRoutes() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route element={<RequireAuth />}>
          <Route path="/" element={<p>Protected content</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("RequireAuth", () => {
  it("shows neither the login page nor the protected content while loading", () => {
    mockedUseCurrentUser.mockReturnValue({
      status: "loading",
      user: null,
      login: vi.fn(),
      logout: vi.fn(),
    });

    renderWithRoutes();

    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
    expect(screen.queryByText("Login page")).not.toBeInTheDocument();
  });

  it("redirects to /login when there is no signed-in user", () => {
    mockedUseCurrentUser.mockReturnValue({
      status: "ready",
      user: null,
      login: vi.fn(),
      logout: vi.fn(),
    });

    renderWithRoutes();

    expect(screen.getByText("Login page")).toBeInTheDocument();
  });

  it("renders the protected content and a logout action when signed in", async () => {
    const logout = vi.fn().mockResolvedValue(undefined);
    mockedUseCurrentUser.mockReturnValue({
      status: "ready",
      user: { id: "1", email: "a@b.com", role: "ADMIN" },
      login: vi.fn(),
      logout,
    });

    renderWithRoutes();
    expect(screen.getByText("Protected content")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Companies" })).toHaveAttribute(
      "href",
      "/companies",
    );
    expect(screen.getByRole("link", { name: "Contacts" })).toHaveAttribute(
      "href",
      "/contacts",
    );
    expect(screen.getByRole("link", { name: "Deals" })).toHaveAttribute(
      "href",
      "/deals",
    );
    expect(screen.getByRole("link", { name: "Users" })).toHaveAttribute(
      "href",
      "/users",
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Log out" }));

    expect(logout).toHaveBeenCalled();
  });
});
