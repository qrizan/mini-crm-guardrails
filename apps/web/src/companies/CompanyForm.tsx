import { useState, type SyntheticEvent } from "react";
import { ApiError } from "../api/client";

export interface CompanyFormValues {
  name: string;
  website: string;
  notes: string;
}

interface CompanyFormProps {
  initialValues: CompanyFormValues;
  submitLabel: string;
  onSubmit: (values: CompanyFormValues) => Promise<void>;
}

export function CompanyForm({
  initialValues,
  submitLabel,
  onSubmit,
}: CompanyFormProps) {
  const [name, setName] = useState(initialValues.name);
  const [website, setWebsite] = useState(initialValues.website);
  const [notes, setNotes] = useState(initialValues.notes);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (name.trim() === "") {
      setError("Name is required.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ name, website, notes });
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
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="flex max-w-md flex-col gap-4"
    >
      <label className="flex flex-col gap-1 text-sm font-medium">
        Name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="input w-full"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Website
        <input
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
          className="input w-full"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Notes
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className="textarea w-full"
        />
      </label>
      {error && (
        <p role="alert" className="alert alert-error text-sm">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="btn btn-primary self-start"
      >
        {submitLabel}
      </button>
    </form>
  );
}
