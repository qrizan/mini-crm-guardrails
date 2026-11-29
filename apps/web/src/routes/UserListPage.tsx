import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ApiError, apiGet } from "../api/client";
import type { User } from "../users/User";

export function UserListPage() {
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    apiGet<User[]>("/users")
      .then((result) => {
        if (active) {
          setUsers(result);
          setStatus("ready");
        }
      })
      .catch((err: unknown) => {
        if (active) {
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
  }, []);

  if (status === "loading") {
    return <p className="p-4">Loading…</p>;
  }

  if (status === "error") {
    return (
      <p role="alert" className="alert alert-error">
        {error}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Users</h1>
        <Link to="/users/new" className="btn btn-primary btn-sm">
          New user
        </Link>
      </div>
      <ul className="menu w-full rounded-box bg-base-100 p-0">
        {users.map((user) => (
          <li key={user.id}>
            <div className="flex items-center justify-between">
              <Link to={`/users/${user.id}`}>{user.email}</Link>{" "}
              <span className="text-sm opacity-70">({user.role})</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
