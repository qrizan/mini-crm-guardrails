import { useState, type SyntheticEvent } from "react";
import { useNavigate } from "react-router";
import { ApiError, apiPost } from "../api/client";
import type { User } from "../users/User";

type Role = "ADMIN" | "MANAGER" | "SALES";

export function UserNewPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("SALES");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await apiPost<User>("/users", { email, password, role });
      void navigate(`/users/${user.id}`, { replace: true });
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
    <div className="card bg-base-100 shadow-sm">
      <div className="card-body gap-4">
        <h1 className="text-2xl font-bold">New user</h1>
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="flex max-w-md flex-col gap-4"
        >
          <label className="flex flex-col gap-1 text-sm font-medium">
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="input w-full"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              className="input w-full"
            />
          </label>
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
            Create
          </button>
        </form>
      </div>
    </div>
  );
}
