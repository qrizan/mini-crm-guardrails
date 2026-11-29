import { Link, Navigate, Outlet } from "react-router";
import { useCurrentUser } from "../auth/CurrentUserContext";

export function RequireAuth() {
  const { status, user, logout } = useCurrentUser();

  if (status === "loading") {
    return <p className="p-4">Loading…</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-base-200">
      <header className="navbar bg-base-100 shadow-sm px-4">
        <nav className="flex flex-1 gap-4">
          <Link to="/companies" className="link link-hover">
            Companies
          </Link>
          <Link to="/contacts" className="link link-hover">
            Contacts
          </Link>
          <Link to="/deals" className="link link-hover">
            Deals
          </Link>
          <Link to="/users" className="link link-hover">
            Users
          </Link>
        </nav>
        <span className="mr-4 text-sm opacity-70">
          {user.email} ({user.role})
        </span>
        <button
          type="button"
          onClick={() => void logout()}
          className="btn btn-outline btn-sm"
        >
          Log out
        </button>
      </header>
      <main className="mx-auto max-w-4xl p-4">
        <Outlet />
      </main>
    </div>
  );
}
