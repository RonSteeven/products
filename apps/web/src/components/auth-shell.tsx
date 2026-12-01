"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
} from "react";
import { clearToken, decodeToken, type SessionUser, useToken } from "@/lib/session";

interface Session {
  token: string;
  user: SessionUser;
  isAdmin: boolean;
  /** Descarta el token y vuelve al login (ej. ante un 401). */
  logout: () => void;
}

const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession debe usarse dentro de <AuthShell>");
  return session;
}

/**
 * Protege las pantallas: sin token válido redirige a /login.
 * Los hijos solo se montan en el cliente, con la sesión ya leída de localStorage.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const token = useToken();
  const user = useMemo(() => (token ? decodeToken(token) : null), [token]);

  useEffect(() => {
    if (token === undefined) return; // aún no se leyó localStorage
    if (!token || !user) {
      if (token) clearToken();
      router.replace("/login");
    }
  }, [token, user, router]);

  // Recarga completa: Next conserva las páginas visitadas (Activity) y su estado
  // no debe quedar visible para el siguiente usuario.
  const logout = useCallback(() => {
    clearToken();
    window.location.replace("/login");
  }, []);

  const session = useMemo<Session | null>(
    () => (token && user ? { token, user, isAdmin: user.role === "admin", logout } : null),
    [token, user, logout],
  );

  if (!session || !user) {
    return <p className="p-6 text-sm text-zinc-500">Cargando…</p>;
  }

  return (
    <SessionContext.Provider value={session}>
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/products" className="font-semibold">
            Catálogo de Productos UPC
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-zinc-600">
              {user.username}{" "}
              <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs font-medium uppercase">
                {user.role}
              </span>
            </span>
            <button
              type="button"
              onClick={session.logout}
              className="rounded-md border border-zinc-300 px-3 py-1.5 hover:bg-zinc-100"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
    </SessionContext.Provider>
  );
}
