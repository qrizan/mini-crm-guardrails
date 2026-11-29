import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../api/client";
import { CompanyForm } from "./CompanyForm";

const emptyValues = { name: "", website: "", notes: "" };

describe("CompanyForm", () => {
  it("shows the given initial values in the fields", () => {
    render(
      <CompanyForm
        initialValues={{ name: "Acme", website: "acme.test", notes: "VIP" }}
        submitLabel="Save"
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Name")).toHaveValue("Acme");
    expect(screen.getByLabelText("Website")).toHaveValue("acme.test");
    expect(screen.getByLabelText("Notes")).toHaveValue("VIP");
  });

  it("submits the entered values", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <CompanyForm
        initialValues={emptyValues}
        submitLabel="Create"
        onSubmit={onSubmit}
      />,
    );
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("Name"), "Acme");
    await user.type(screen.getByLabelText("Website"), "acme.test");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Acme",
      website: "acme.test",
      notes: "",
    });
  });

  it("rejects a blank name without calling onSubmit", async () => {
    const onSubmit = vi.fn();
    render(
      <CompanyForm
        initialValues={emptyValues}
        submitLabel="Create"
        onSubmit={onSubmit}
      />,
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Name is required.",
    );
  });

  it("shows the backend's error message when onSubmit fails", async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new ApiError(404, {}, "company not found"));
    render(
      <CompanyForm
        initialValues={{ ...emptyValues, name: "Acme" }}
        submitLabel="Save"
        onSubmit={onSubmit}
      />,
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "company not found",
    );
  });
});
