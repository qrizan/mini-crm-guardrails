import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ApiError, apiDelete, apiGet, apiPatch } from "../api/client";
import type { Deal } from "../deals/Deal";
import { DealForm, type DealFormValues } from "../deals/DealForm";

export function DealDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [status, setStatus] = useState<
    "loading" | "ready" | "not-found" | "error"
  >("loading");
  const [deal, setDeal] = useState<Deal | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    apiGet<Deal>(`/deals/${id}`)
      .then((result) => {
        if (active) {
          setDeal(result);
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

  async function handleSave(values: DealFormValues) {
    const updated = await apiPatch<Deal>(`/deals/${id}`, values);
    setDeal(updated);
    setEditing(false);
  }

  async function handleDelete() {
    if (!deal) return;
    if (!window.confirm("Delete this deal? This cannot be undone.")) {
      return;
    }
    setDeleteError(null);
    setDeleting(true);
    try {
      await apiDelete(`/deals/${id}`);
      void navigate(`/deals?contactId=${deal.contactId}`);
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
          <p>Deal not found.</p>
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

  if (!deal) {
    return null;
  }

  if (editing) {
    return (
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <DealForm
            initialValues={{
              title: deal.title,
              value: deal.value,
              stage: deal.stage,
              notes: deal.notes ?? "",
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
        <h1 className="text-2xl font-bold">{deal.title}</h1>
        <p>Value: {deal.value}</p>
        <p>Stage: {deal.stage}</p>
        <p>Notes: {deal.notes ?? "—"}</p>
        <p>Contact: {deal.contactId}</p>
        <p>Closed at: {deal.closedAt ?? "—"}</p>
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
      </div>
    </div>
  );
}
