import { Link, NavLink, Navigate, Outlet } from "react-router";
import { useCurrentUser } from "../auth/CurrentUserContext";

function navLinkClassName({ isActive }: { isActive: boolean }) {
  return isActive
    ? "link link-hover font-semibold text-primary"
    : "link link-hover";
}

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
      <header className="navbar gap-4 bg-base-100 px-6 shadow-sm">
        <div className="flex flex-1 items-center gap-6">
          <Link to="/" className="text-lg font-bold">
            Mini CRM
          </Link>
          <nav className="flex gap-4">
            <NavLink to="/companies" className={navLinkClassName}>
              Companies
            </NavLink>
            <NavLink to="/contacts" className={navLinkClassName}>
              Contacts
            </NavLink>
            <NavLink to="/deals" className={navLinkClassName}>
              Deals
            </NavLink>
            <NavLink to="/users" className={navLinkClassName}>
              Users
            </NavLink>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm opacity-70">
            {user.email} ({user.role})
          </span>
          <button
            type="button"
            onClick={() => void logout()}
            className="btn btn-outline btn-sm"
          >
            Log out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-4xl p-6">
        <Outlet />
      </main>
    </div>
  );
}
