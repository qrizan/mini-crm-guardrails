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
    return <p className="p-4">Loading…</p>;
  }

  if (status === "not-found") {
    return (
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <p>Company not found.</p>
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

  if (!company) {
    return null;
  }

  if (editing) {
    return (
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <CompanyForm
            initialValues={{
              name: company.name,
              website: company.website ?? "",
              notes: company.notes ?? "",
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
        <h1 className="text-2xl font-bold">{company.name}</h1>
        <p>Website: {company.website ?? "—"}</p>
        <p>Notes: {company.notes ?? "—"}</p>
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
          <Link to={`/contacts?companyId=${company.id}`} className="link">
            Contacts
          </Link>
          <Link to={`/contacts/new?companyId=${company.id}`} className="link">
            New contact
          </Link>
        </nav>
      </div>
    </div>
  );
}
