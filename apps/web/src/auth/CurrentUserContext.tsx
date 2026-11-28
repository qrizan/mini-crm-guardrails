import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { apiGet, apiPost } from "../api/client";

export interface CurrentUser {
  id: string;
  email: string;
  role: "ADMIN" | "MANAGER" | "SALES";
}

interface CurrentUserContextValue {
  status: "loading" | "ready";
  user: CurrentUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const CurrentUserContext = createContext<CurrentUserContextValue | undefined>(
  undefined,
);

export function CurrentUserProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    let active = true;

    apiGet<CurrentUser>("/auth/me")
      .then((currentUser) => {
        if (active) {
          setUser(currentUser);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setStatus("ready");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const currentUser = await apiPost<CurrentUser>("/auth/login", {
      email,
      password,
    });
    setUser(currentUser);
    setStatus("ready");
  }, []);

  const logout = useCallback(async () => {
    await apiPost("/auth/logout").catch(() => undefined);
    setUser(null);
    setStatus("ready");
  }, []);

  return (
    <CurrentUserContext.Provider value={{ status, user, login, logout }}>
      {children}
    </CurrentUserContext.Provider>
  );
}

export function useCurrentUser(): CurrentUserContextValue {
  const context = useContext(CurrentUserContext);
  if (!context) {
    throw new Error("useCurrentUser must be used within a CurrentUserProvider");
  }
  return context;
}
