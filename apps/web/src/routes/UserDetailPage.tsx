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
    return <p>Loading…</p>;
  }

  if (status === "not-found") {
    return <p>User not found.</p>;
  }

  if (status === "error") {
    return <p role="alert">{error}</p>;
  }

  if (!user) {
    return null;
  }

  if (editing) {
    return (
      <form onSubmit={(event) => void handleSave(event)}>
        <h1>{user.email}</h1>
        <label>
          Role
          <select
            value={role}
            onChange={(event) => setRole(event.target.value as Role)}
          >
            <option value="ADMIN">ADMIN</option>
            <option value="MANAGER">MANAGER</option>
            <option value="SALES">SALES</option>
          </select>
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>
          Save
        </button>
      </form>
    );
  }

  return (
    <div>
      <h1>{user.email}</h1>
      <p>Role: {user.role}</p>
      {currentUser && currentUser.id !== user.id && (
        <button type="button" onClick={startEditing}>
          Edit
        </button>
      )}
    </div>
  );
}
