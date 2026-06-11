import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from "react";
import { api, clearToken, getToken, setToken } from "./api";
import type { Subject, Tag, User } from "../types";

interface AppState {
  user: User | null;
  loading: boolean;
  subjects: Subject[];
  tags: Tag[];
  dark: boolean;
  toggleDark: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshSubjects: () => Promise<void>;
  refreshTags: () => Promise<void>;
}

const Ctx = createContext<AppState>(null as unknown as AppState);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [dark, setDark] = useState(
    () =>
      localStorage.getItem("studyhub_theme") === "dark" ||
      (!localStorage.getItem("studyhub_theme") &&
        window.matchMedia("(prefers-color-scheme: dark)").matches)
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("studyhub_theme", dark ? "dark" : "light");
  }, [dark]);

  const refreshSubjects = useCallback(async () => {
    setSubjects(await api.get<Subject[]>("/subjects"));
  }, []);
  const refreshTags = useCallback(async () => {
    setTags(await api.get<Tag[]>("/tags"));
  }, []);

  useEffect(() => {
    (async () => {
      if (!getToken()) return setLoading(false);
      try {
        const me = await api.get<User>("/auth/me");
        setUser(me);
        await Promise.all([refreshSubjects(), refreshTags()]);
      } catch {
        clearToken();
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshSubjects, refreshTags]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post<{ token: string; user: User }>("/auth/login", { email, password });
    setToken(res.token);
    setUser(res.user);
    await Promise.all([refreshSubjects(), refreshTags()]);
  }, [refreshSubjects, refreshTags]);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await api.post<{ token: string; user: User }>("/auth/register", { name, email, password });
    setToken(res.token);
    setUser(res.user);
    await Promise.all([refreshSubjects(), refreshTags()]);
  }, [refreshSubjects, refreshTags]);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setSubjects([]);
    setTags([]);
  }, []);

  const value = useMemo(
    () => ({
      user, loading, subjects, tags, dark,
      toggleDark: () => setDark((d) => !d),
      login, register, logout, refreshSubjects, refreshTags,
    }),
    [user, loading, subjects, tags, dark, login, register, logout, refreshSubjects, refreshTags]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
