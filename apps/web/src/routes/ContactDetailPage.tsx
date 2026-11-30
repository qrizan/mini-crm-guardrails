import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ApiError, apiDelete, apiGet, apiPatch } from "../api/client";
import type { Contact } from "../contacts/Contact";
import { ContactForm, type ContactFormValues } from "../contacts/ContactForm";

export function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [status, setStatus] = useState<
    "loading" | "ready" | "not-found" | "error"
  >("loading");
  const [contact, setContact] = useState<Contact | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    apiGet<Contact>(`/contacts/${id}`)
      .then((result) => {
        if (active) {
          setContact(result);
          setStatus("ready");
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) {
          setStatus("not-found");
        } else {
          setError(
            err instanceof ApiError
              ? err.message
              : "Something went wrong. Try again.",
          );
          setStatus("error");
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  async function handleSave(values: ContactFormValues) {
    const updated = await apiPatch<Contact>(`/contacts/${id}`, values);
    setContact(updated);
    setEditing(false);
  }

  async function handleDelete() {
    if (!contact) return;
    if (!window.confirm("Delete this contact? This cannot be undone.")) {
      return;
    }
    setDeleteError(null);
    setDeleting(true);
    try {
      await apiDelete(`/contacts/${id}`);
      void navigate(`/contacts?companyId=${contact.companyId}`);
    } catch (err) {
      setDeleteError(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Try again.",
      );
    } finally {
      setDeleting(false);
    }
  }

  if (status === "loading") {
    return <p className="p-4">Loading…</p>;
  }

  if (status === "not-found") {
    return (
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <p>Contact not found.</p>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <p role="alert" className="alert alert-error">
            {error}
          </p>
        </div>
      </div>
    );
  }

  if (!contact) {
    return null;
  }

  if (editing) {
    return (
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <ContactForm
            initialValues={{
              name: contact.name,
              email: contact.email ?? "",
              phone: contact.phone ?? "",
              title: contact.title ?? "",
              notes: contact.notes ?? "",
            }}
            submitLabel="Save"
            onSubmit={handleSave}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="card bg-base-100 shadow-sm">
      <div className="card-body gap-4">
        <h1 className="text-2xl font-bold">{contact.name}</h1>
        <p>Email: {contact.email ?? "—"}</p>
        <p>Phone: {contact.phone ?? "—"}</p>
        <p>Title: {contact.title ?? "—"}</p>
        <p>Notes: {contact.notes ?? "—"}</p>
        <p>Company: {contact.companyId}</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="btn btn-sm"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={deleting}
            className="btn btn-sm btn-error"
          >
            Delete
          </button>
        </div>
        {deleteError && (
          <p role="alert" className="alert alert-error">
            {deleteError}
          </p>
        )}
        <div className="divider my-0" />
        <nav className="flex gap-4">
          <Link to={`/deals?contactId=${contact.id}`} className="link">
            Deals
          </Link>
          <Link to={`/deals/new?contactId=${contact.id}`} className="link">
            New deal
          </Link>
        </nav>
      </div>
    </div>
  );
}
