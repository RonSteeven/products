"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { login } from "@/lib/auth";
import { saveToken, useToken } from "@/lib/session";

export default function LoginPage() {
  const router = useRouter();
  const token = useToken();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Con sesión iniciada no tiene sentido mostrar el login.
  useEffect(() => {
    if (token) router.replace("/products");
  }, [token, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const missing = [!username.trim() && "usuario", !password && "contraseña"].filter(Boolean);
    if (missing.length > 0) {
      setError(`Ingresa ${missing.join(" y ")}.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const { accessToken } = await login(username.trim(), password);
      saveToken(accessToken);
      router.replace("/products");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo iniciar sesión.");
      setSubmitting(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-sm rounded-lg border border-zinc-200 bg-white p-8 shadow-sm"
      >
        <h1 className="text-xl font-semibold">Catálogo de Productos UPC</h1>
        <p className="mt-1 text-sm text-zinc-500">Inicia sesión para continuar</p>

        <label className="mt-6 block text-sm font-medium" htmlFor="username">
          Usuario
        </label>
        <input
          id="username"
          type="email"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
          placeholder="admin@prueba.local"
        />

        <label className="mt-4 block text-sm font-medium" htmlFor="password">
          Contraseña
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
        />

        {error && (
          <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-6 w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60"
        >
          {submitting ? "Ingresando…" : "Iniciar sesión"}
        </button>
      </form>
    </main>
  );
}
