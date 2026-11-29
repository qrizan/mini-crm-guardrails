import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../api/client";
import { DealForm } from "./DealForm";

const emptyValues = { title: "", value: 0, stage: "OPEN" as const, notes: "" };

describe("DealForm", () => {
  it("shows the given initial values in the fields", () => {
    render(
      <DealForm
        initialValues={{
          title: "Big Deal",
          value: 1000,
          stage: "WON",
          notes: "Closed fast",
        }}
        submitLabel="Save"
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Title")).toHaveValue("Big Deal");
    expect(screen.getByLabelText("Value")).toHaveValue(1000);
    expect(screen.getByLabelText("Stage")).toHaveValue("WON");
    expect(screen.getByLabelText("Notes")).toHaveValue("Closed fast");
  });

  it("submits the entered values", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <DealForm
        initialValues={emptyValues}
        submitLabel="Create"
        onSubmit={onSubmit}
      />,
    );
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("Title"), "Big Deal");
    await user.clear(screen.getByLabelText("Value"));
    await user.type(screen.getByLabelText("Value"), "1500");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: "Big Deal",
      value: 1500,
      stage: "OPEN",
      notes: "",
    });
  });

  it("rejects a blank title without calling onSubmit", async () => {
    const onSubmit = vi.fn();
    render(
      <DealForm
        initialValues={{ ...emptyValues, value: 100 }}
        submitLabel="Create"
        onSubmit={onSubmit}
      />,
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Title is required.",
    );
  });

  it("rejects a non-numeric value without calling onSubmit", async () => {
    const onSubmit = vi.fn();
    render(
      <DealForm
        initialValues={{ ...emptyValues, title: "Big Deal" }}
        submitLabel="Create"
        onSubmit={onSubmit}
      />,
    );
    const user = userEvent.setup();

    await user.clear(screen.getByLabelText("Value"));
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Value must be a number.",
    );
  });

  it("shows the backend's error message when onSubmit fails", async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new ApiError(404, {}, "contact not found"));
    render(
      <DealForm
        initialValues={{ ...emptyValues, title: "Big Deal", value: 100 }}
        submitLabel="Save"
        onSubmit={onSubmit}
      />,
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "contact not found",
    );
  });
});
