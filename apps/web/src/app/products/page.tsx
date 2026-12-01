"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { fetchProducts, type Product } from "@/lib/products";
import { clearToken, decodeToken, useToken } from "@/lib/session";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; products: Product[] };

/** "2026-01-15T14:30:00Z" → "2026-01-15 14:30:00 UTC" (sin convertir de zona). */
function formatUtc(iso: string): string {
  return iso.replace("T", " ").replace("Z", " UTC");
}

export default function ProductsPage() {
  const router = useRouter();
  const token = useToken();
  const user = token ? decodeToken(token) : null;
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    if (token === undefined) return; // aún no se leyó localStorage
    if (!token) {
      router.replace("/login");
      return;
    }

    let cancelled = false;
    fetchProducts(token)
      .then((products) => {
        if (!cancelled) setState({ status: "ready", products });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          clearToken(); // token inválido: vuelve al login
          return;
        }
        setState({
          status: "error",
          message: err instanceof Error ? err.message : "Error al cargar los productos",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [token, router]);

  function logout() {
    clearToken();
    router.replace("/login");
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <h1 className="font-semibold">Catálogo de Productos UPC</h1>
          {user && (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-zinc-600">
                {user.username}{" "}
                <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs font-medium uppercase">
                  {user.role}
                </span>
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-md border border-zinc-300 px-3 py-1.5 hover:bg-zinc-100"
              >
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Productos</h2>
          {state.status === "ready" && (
            <span className="text-sm text-zinc-500">{state.products.length} productos</span>
          )}
        </div>

        {state.status === "loading" && <p className="text-sm text-zinc-500">Cargando productos…</p>}

        {state.status === "error" && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.message}
          </p>
        )}

        {state.status === "ready" && (
          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-3 py-2 font-medium">UpcDescription</th>
                  <th className="px-3 py-2 font-medium">UpcCode</th>
                  <th className="px-3 py-2 font-medium">Categoría</th>
                  <th className="px-3 py-2 font-medium">SubCategoría</th>
                  <th className="px-3 py-2 font-medium">Fecha de alta</th>
                  <th className="px-3 py-2 font-medium">Fecha de modificación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {state.products.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50">
                    <td className="px-3 py-2">
                      {p.upcDescription ?? <span className="text-zinc-400">Sin descripción</span>}
                    </td>
                    <td className="px-3 py-2 font-mono">{p.upcCode}</td>
                    <td className="px-3 py-2">{p.categoryCode}</td>
                    <td className="px-3 py-2">{p.subCategoryCode}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                      {formatUtc(p.dateAdded)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                      {formatUtc(p.updatedDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
