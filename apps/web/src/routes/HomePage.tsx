import { useCurrentUser } from "../auth/CurrentUserContext";

export function HomePage() {
  const { user } = useCurrentUser();

  return <p className="text-lg">Signed in as {user?.email}.</p>;
}
