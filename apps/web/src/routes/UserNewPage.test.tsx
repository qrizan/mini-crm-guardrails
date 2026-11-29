import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useParams } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UserNewPage } from "./UserNewPage";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

function UserDetailStub() {
  const { id } = useParams<{ id: string }>();
  return <p>User detail {id}</p>;
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/users/new"]}>
      <Routes>
        <Route path="/users/new" element={<UserNewPage />} />
        <Route path="/users/:id" element={<UserDetailStub />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("UserNewPage", () => {
  it("shows a create form defaulting role to SALES", () => {
    renderPage();

    expect(screen.getByLabelText("Email")).toHaveValue("");
    expect(screen.getByLabelText("Password")).toHaveValue("");
    expect(screen.getByLabelText("Role")).toHaveValue("SALES");
  });

  it("creates the user and navigates to its detail page", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        jsonResponse(201, { id: "7", email: "jane@acme.test", role: "ADMIN" }),
      );

    renderPage();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("Email"), "jane@acme.test");
    await user.type(screen.getByLabelText("Password"), "s3cret-pass");
    await user.selectOptions(screen.getByLabelText("Role"), "ADMIN");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("User detail 7")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/users",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          email: "jane@acme.test",
          password: "s3cret-pass",
          role: "ADMIN",
        }),
      }),
    );
  });

  it("shows the backend's error when creation fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(409, { error: "email already in use" }),
    );

    renderPage();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("Email"), "jane@acme.test");
    await user.type(screen.getByLabelText("Password"), "s3cret-pass");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "email already in use",
    );
  });
});
