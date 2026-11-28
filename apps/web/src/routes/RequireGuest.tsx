import { Navigate, Outlet } from "react-router";
import { useCurrentUser } from "../auth/CurrentUserContext";

export function RequireGuest() {
  const { status, user } = useCurrentUser();

  if (status === "loading") {
    return <p>Loading…</p>;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
