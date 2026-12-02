// Solo para el navegador: un import desde un Server Component falla en el build.
import "client-only";

import { useSyncExternalStore } from "react";

/** El token se guarda en localStorage (requisito HU-03) para sobrevivir recargas. */
const TOKEN_KEY = "accessToken";
const CHANGE_EVENT = "session-change";

export type Role = "admin" | "manager";

export interface SessionUser {
  id: number;
  username: string;
  role: Role;
}

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * Lee el payload del JWT solo para mostrar usuario y rol en la UI.
 * No valida la firma: la API es quien decide permisos.
 */
export function decodeToken(token: string): SessionUser | null {
  try {
    const payload = token.split(".")[1];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const data = JSON.parse(json) as { sub?: unknown; username?: unknown; role?: unknown };
    if (
      typeof data.sub !== "number" ||
      typeof data.username !== "string" ||
      (data.role !== "admin" && data.role !== "manager")
    ) {
      return null;
    }
    return { id: data.sub, username: data.username, role: data.role };
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/**
 * Token actual. En el servidor (y en la hidratación) devuelve undefined:
 * "todavía no sabemos", para no redirigir antes de leer localStorage.
 */
export function useToken(): string | null | undefined {
  return useSyncExternalStore(subscribe, getToken, () => undefined);
}
