"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";
import { useSession } from "@/components/auth-shell";
import { Alert, Button, ButtonLink } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { clearFlash, peekFlash } from "@/lib/flash";
import { deleteProduct, fetchProducts, formatUtc, type Product } from "@/lib/products";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; products: Product[] };

export function ProductList() {
  const { token, isAdmin, logout } = useSession();
  const [state, setState] = useState<State>({ status: "loading" });
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Next conserva esta página oculta (Activity) al navegar: los efectos se
  // limpian al ocultarla y vuelven a correr al mostrarla. Así cada vez que se
  // muestra se recarga el listado y, con él, el mensaje pendiente
  // ("Producto creado", etc.). Al ocultarla se descartan mensajes viejos.
  useLayoutEffect(
    () => () => {
      setNotice(null);
      setActionError(null);
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    fetchProducts(token)
      .then((products) => {
        if (cancelled) return;
        setState({ status: "ready", products });
        const message = peekFlash();
        clearFlash();
        if (message) setNotice(message);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) return logout();
        setState({ status: "error", message: errorText(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  async function handleDelete(product: Product) {
    const name = product.upcDescription ?? product.upcCode;
    if (!window.confirm(`¿Eliminar el producto "${name}" (UPC ${product.upcCode})?`)) return;

    setDeletingId(product.id);
    setActionError(null);
    setNotice(null);
    try {
      await deleteProduct(token, product.id);
      setState((s) =>
        s.status === "ready"
          ? { status: "ready", products: s.products.filter((p) => p.id !== product.id) }
          : s,
      );
      setNotice(`Producto "${name}" eliminado.`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return logout();
      setActionError(errorText(err));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h2 className="text-lg font-semibold">Productos</h2>
          {state.status === "ready" && (
            <span className="text-sm text-zinc-500">{state.products.length} productos</span>
          )}
        </div>
        {isAdmin && (
          <ButtonLink href="/products/new" variant="primary">
            Nuevo producto
          </ButtonLink>
        )}
      </div>

      <div className="mb-4 space-y-2 empty:hidden">
        {notice && <Alert tone="success">{notice}</Alert>}
        {actionError && <Alert>{actionError}</Alert>}
      </div>

      {state.status === "loading" && <p className="text-sm text-zinc-500">Cargando productos…</p>}
      {state.status === "error" && <Alert>{state.message}</Alert>}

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
                <th className="px-3 py-2 font-medium">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {state.products.map((p) => (
                <tr key={p.id} className="hover:bg-zinc-50">
                  <td className="px-3 py-2">
                    <Link href={`/products/${p.id}`} className="hover:underline">
                      {p.upcDescription ?? <span className="text-zinc-400">Sin descripción</span>}
                    </Link>
                  </td>
                  <td className="px-3 py-2 font-mono">{p.upcCode}</td>
                  <td className="px-3 py-2">{p.categoryCode}</td>
                  <td className="px-3 py-2">{p.subCategoryCode}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{formatUtc(p.dateAdded)}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{formatUtc(p.updatedDate)}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <div className="flex justify-end gap-2">
                      <ButtonLink href={`/products/${p.id}`}>Ver</ButtonLink>
                      {isAdmin && (
                        <>
                          <ButtonLink href={`/products/${p.id}/edit`}>Editar</ButtonLink>
                          <Button
                            variant="danger"
                            disabled={deletingId === p.id}
                            onClick={() => handleDelete(p)}
                          >
                            {deletingId === p.id ? "Eliminando…" : "Eliminar"}
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : "Ocurrió un error inesperado";
}
