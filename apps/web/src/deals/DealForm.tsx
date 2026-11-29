import { useState, type SyntheticEvent } from "react";
import { ApiError } from "../api/client";

export type DealStage = "OPEN" | "WON" | "LOST";

export interface DealFormValues {
  title: string;
  value: number;
  stage: DealStage;
  notes: string;
}

interface DealFormProps {
  initialValues: DealFormValues;
  submitLabel: string;
  onSubmit: (values: DealFormValues) => Promise<void>;
}

export function DealForm({
  initialValues,
  submitLabel,
  onSubmit,
}: DealFormProps) {
  const [title, setTitle] = useState(initialValues.title);
  const [value, setValue] = useState(String(initialValues.value));
  const [stage, setStage] = useState<DealStage>(initialValues.stage);
  const [notes, setNotes] = useState(initialValues.notes);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (title.trim() === "") {
      setError("Title is required.");
      return;
    }

    if (value.trim() === "" || Number.isNaN(Number(value))) {
      setError("Value must be a number.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ title, value: Number(value), stage, notes });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)}>
      <label>
        Title
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>
      <label>
        Value
        <input
          type="number"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </label>
      <label>
        Stage
        <select
          value={stage}
          onChange={(event) => setStage(event.target.value as DealStage)}
        >
          <option value="OPEN">OPEN</option>
          <option value="WON">WON</option>
          <option value="LOST">LOST</option>
        </select>
      </label>
      <label>
        Notes
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={submitting}>
        {submitLabel}
      </button>
    </form>
  );
}
