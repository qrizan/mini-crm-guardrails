import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../api/client";
import { ContactForm } from "./ContactForm";

const emptyValues = { name: "", email: "", phone: "", title: "", notes: "" };

describe("ContactForm", () => {
  it("shows the given initial values in the fields", () => {
    render(
      <ContactForm
        initialValues={{
          name: "Jane Doe",
          email: "jane@acme.test",
          phone: "555-0100",
          title: "CTO",
          notes: "VIP",
        }}
        submitLabel="Save"
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Name")).toHaveValue("Jane Doe");
    expect(screen.getByLabelText("Email")).toHaveValue("jane@acme.test");
    expect(screen.getByLabelText("Phone")).toHaveValue("555-0100");
    expect(screen.getByLabelText("Title")).toHaveValue("CTO");
    expect(screen.getByLabelText("Notes")).toHaveValue("VIP");
  });

  it("submits the entered values", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <ContactForm
        initialValues={emptyValues}
        submitLabel="Create"
        onSubmit={onSubmit}
      />,
    );
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("Name"), "Jane Doe");
    await user.type(screen.getByLabelText("Email"), "jane@acme.test");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Jane Doe",
      email: "jane@acme.test",
      phone: "",
      title: "",
      notes: "",
    });
  });

  it("rejects a blank name without calling onSubmit", async () => {
    const onSubmit = vi.fn();
    render(
      <ContactForm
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
      <ContactForm
        initialValues={{ ...emptyValues, name: "Jane Doe" }}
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
