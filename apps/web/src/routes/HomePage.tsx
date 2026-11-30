import { useCurrentUser } from "../auth/CurrentUserContext";

export function HomePage() {
  const { user } = useCurrentUser();

  return (
    <div className="card bg-base-100 shadow-sm">
      <div className="card-body">
        <p className="text-lg">Signed in as {user?.email}.</p>
      </div>
    </div>
  );
}
