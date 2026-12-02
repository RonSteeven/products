// Solo para el navegador: un import desde un Server Component falla en el build.
import "client-only";

import { useParams } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import { useSession } from "@/components/auth-shell";
import { ApiError } from "@/lib/api";
import { fetchProduct, type Product } from "@/lib/products";

export type ProductState =
  | { status: "loading" }
  | { status: "not-found"; message: string }
  | { status: "error"; message: string }
  | { status: "ready"; product: Product };

/** Carga el producto del segmento [id] de la URL. */
export function useProductFromRoute(): ProductState {
  const { id } = useParams<{ id: string }>();
  const { token, logout } = useSession();
  const [state, setState] = useState<{ id: string; value: ProductState } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchProduct(token, id)
      .then((product) => !cancelled && setState({ id, value: { status: "ready", product } }))
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) return logout();
        const message = err instanceof Error ? err.message : "Error al cargar el producto";
        const status = err instanceof ApiError && (err.status === 404 || err.status === 400)
          ? "not-found"
          : "error";
        setState({ id, value: { status, message } });
      });
    return () => {
      cancelled = true;
    };
  }, [token, id, logout]);

  // Al ocultarse la página (Activity) se descarta el producto: al volver se
  // recarga y el formulario de edición arranca con datos frescos.
  useLayoutEffect(() => () => setState(null), []);

  return state && state.id === id ? state.value : { status: "loading" };
}
