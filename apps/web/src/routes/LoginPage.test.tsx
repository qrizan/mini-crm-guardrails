import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../api/client";
import { useCurrentUser } from "../auth/CurrentUserContext";
import { LoginPage } from "./LoginPage";

vi.mock("../auth/CurrentUserContext", () => ({
  useCurrentUser: vi.fn(),
}));

const mockedUseCurrentUser = vi.mocked(useCurrentUser);

function renderLoginPage() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <LoginPage />
    </MemoryRouter>,
  );
}

describe("LoginPage", () => {
  it("submits the entered email and password to login", async () => {
    const login = vi.fn().mockResolvedValue(undefined);
    mockedUseCurrentUser.mockReturnValue({
      status: "ready",
      user: null,
      login,
      logout: vi.fn(),
    });

    renderLoginPage();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("Email"), "a@b.com");
    await user.type(screen.getByLabelText("Password"), "secret");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(login).toHaveBeenCalledWith("a@b.com", "secret");
  });

  it("shows the backend's error message when login fails", async () => {
    const login = vi
      .fn()
      .mockRejectedValue(new ApiError(401, {}, "invalid email or password"));
    mockedUseCurrentUser.mockReturnValue({
      status: "ready",
      user: null,
      login,
      logout: vi.fn(),
    });

    renderLoginPage();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("Email"), "a@b.com");
    await user.type(screen.getByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "invalid email or password",
    );
  });
});
