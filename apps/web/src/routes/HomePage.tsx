import { useCurrentUser } from "../auth/CurrentUserContext";

export function HomePage() {
  const { user } = useCurrentUser();

  return <p>Signed in as {user?.email}.</p>;
}
