import { Link, Navigate, Outlet } from "react-router";
import { useCurrentUser } from "../auth/CurrentUserContext";

export function RequireAuth() {
  const { status, user, logout } = useCurrentUser();

  if (status === "loading") {
    return <p>Loading…</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div>
      <header>
        <nav>
          <Link to="/companies">Companies</Link>
          <Link to="/contacts">Contacts</Link>
          <Link to="/deals">Deals</Link>
          <Link to="/users">Users</Link>
        </nav>
        <span>
          {user.email} ({user.role})
        </span>
        <button type="button" onClick={() => void logout()}>
          Log out
        </button>
      </header>
      <Outlet />
    </div>
  );
}
