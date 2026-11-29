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
    return <p>Loading…</p>;
  }

  if (status === "error") {
    return <p role="alert">{error}</p>;
  }

  return (
    <div>
      <h1>Users</h1>
      <Link to="/users/new">New user</Link>
      <ul>
        {users.map((user) => (
          <li key={user.id}>
            <Link to={`/users/${user.id}`}>{user.email}</Link> ({user.role})
          </li>
        ))}
      </ul>
    </div>
  );
}
