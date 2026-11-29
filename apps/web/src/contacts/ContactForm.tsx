import { useState, type SyntheticEvent } from "react";
import { ApiError } from "../api/client";

export interface ContactFormValues {
  name: string;
  email: string;
  phone: string;
  title: string;
  notes: string;
}

interface ContactFormProps {
  initialValues: ContactFormValues;
  submitLabel: string;
  onSubmit: (values: ContactFormValues) => Promise<void>;
}

export function ContactForm({
  initialValues,
  submitLabel,
  onSubmit,
}: ContactFormProps) {
  const [name, setName] = useState(initialValues.name);
  const [email, setEmail] = useState(initialValues.email);
  const [phone, setPhone] = useState(initialValues.phone);
  const [title, setTitle] = useState(initialValues.title);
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
      await onSubmit({ name, email, phone, title, notes });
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
        Email
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="input w-full"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Phone
        <input
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          className="input w-full"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Title
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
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
