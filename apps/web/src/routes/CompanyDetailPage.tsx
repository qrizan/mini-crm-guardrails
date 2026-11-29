import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ApiError, apiDelete, apiGet, apiPatch } from "../api/client";
import type { Company } from "../companies/Company";
import { CompanyForm, type CompanyFormValues } from "../companies/CompanyForm";

export function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [status, setStatus] = useState<
    "loading" | "ready" | "not-found" | "error"
  >("loading");
  const [company, setCompany] = useState<Company | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    apiGet<Company>(`/companies/${id}`)
      .then((result) => {
        if (active) {
          setCompany(result);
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

  async function handleSave(values: CompanyFormValues) {
    const updated = await apiPatch<Company>(`/companies/${id}`, values);
    setCompany(updated);
    setEditing(false);
  }

  async function handleDelete() {
    if (!window.confirm("Delete this company? This cannot be undone.")) {
      return;
    }
    setDeleteError(null);
    setDeleting(true);
    try {
      await apiDelete(`/companies/${id}`);
      void navigate("/companies");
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
    return <p>Loading…</p>;
  }

  if (status === "not-found") {
    return <p>Company not found.</p>;
  }

  if (status === "error") {
    return <p role="alert">{error}</p>;
  }

  if (!company) {
    return null;
  }

  if (editing) {
    return (
      <CompanyForm
        initialValues={{
          name: company.name,
          website: company.website ?? "",
          notes: company.notes ?? "",
        }}
        submitLabel="Save"
        onSubmit={handleSave}
      />
    );
  }

  return (
    <div>
      <h1>{company.name}</h1>
      <p>Website: {company.website ?? "—"}</p>
      <p>Notes: {company.notes ?? "—"}</p>
      <button type="button" onClick={() => setEditing(true)}>
        Edit
      </button>
      <button
        type="button"
        onClick={() => void handleDelete()}
        disabled={deleting}
      >
        Delete
      </button>
      {deleteError && <p role="alert">{deleteError}</p>}
      <nav>
        <Link to={`/contacts?companyId=${company.id}`}>Contacts</Link>
        <Link to={`/contacts/new?companyId=${company.id}`}>New contact</Link>
      </nav>
    </div>
  );
}
