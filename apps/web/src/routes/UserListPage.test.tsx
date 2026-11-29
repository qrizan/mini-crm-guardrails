import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UserListPage } from "./UserListPage";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/users"]}>
      <UserListPage />
    </MemoryRouter>,
  );
}

describe("UserListPage", () => {
  it("renders every user it is given, each linking to its detail page", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(200, [
        { id: "1", email: "jane@acme.test", role: "ADMIN" },
        { id: "2", email: "john@acme.test", role: "SALES" },
      ]),
    );

    renderPage();

    const janeLink = await screen.findByRole("link", {
      name: "jane@acme.test",
    });
    expect(janeLink).toHaveAttribute("href", "/users/1");
    expect(janeLink.closest("li")).toHaveTextContent("jane@acme.test (ADMIN)");

    const johnLink = screen.getByRole("link", { name: "john@acme.test" });
    expect(johnLink).toHaveAttribute("href", "/users/2");
    expect(johnLink.closest("li")).toHaveTextContent("john@acme.test (SALES)");
  });

  it("links to the create-user page", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(200, []));

    renderPage();

    expect(
      await screen.findByRole("link", { name: "New user" }),
    ).toHaveAttribute("href", "/users/new");
  });

  it("shows an error message when the request fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(403, { error: "forbidden" }),
    );

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("forbidden");
  });
});
