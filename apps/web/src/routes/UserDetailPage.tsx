import { useEffect, useState, type SyntheticEvent } from "react";
import { useParams } from "react-router";
import { ApiError, apiGet, apiPatch } from "../api/client";
import { useCurrentUser } from "../auth/CurrentUserContext";
import type { User } from "../users/User";

type Role = "ADMIN" | "MANAGER" | "SALES";

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user: currentUser } = useCurrentUser();
  const [status, setStatus] = useState<
    "loading" | "ready" | "not-found" | "error"
  >("loading");
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [role, setRole] = useState<Role>("SALES");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    apiGet<User>(`/users/${id}`)
      .then((result) => {
        if (active) {
          setUser(result);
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

  function startEditing() {
    if (!user) return;
    setRole(user.role);
    setError(null);
    setEditing(true);
  }

  async function handleSave(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const updated = await apiPatch<User>(`/users/${id}`, { role });
      setUser(updated);
      setEditing(false);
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

  if (status === "loading") {
    return <p className="p-4">Loading…</p>;
  }

  if (status === "not-found") {
    return (
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <p>User not found.</p>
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

  if (!user) {
    return null;
  }

  if (editing) {
    return (
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <form
            onSubmit={(event) => void handleSave(event)}
            className="flex max-w-md flex-col gap-4"
          >
            <h1 className="text-2xl font-bold">{user.email}</h1>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Role
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as Role)}
                className="select w-full"
              >
                <option value="ADMIN">ADMIN</option>
                <option value="MANAGER">MANAGER</option>
                <option value="SALES">SALES</option>
              </select>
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
              Save
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="card bg-base-100 shadow-sm">
      <div className="card-body gap-4">
        <h1 className="text-2xl font-bold">{user.email}</h1>
        <p>Role: {user.role}</p>
        {currentUser && currentUser.id !== user.id && (
          <button type="button" onClick={startEditing} className="btn btn-sm">
            Edit
          </button>
        )}
      </div>
    </div>
  );
}
