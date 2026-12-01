import { Suspense } from "react";
import { EditProduct } from "./edit-product";

// Depende de la sesión en localStorage: no se puede prerenderizar (ver layout.tsx).
export const instant = false;

export default function EditProductPage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Cargando producto…</p>}>
      <EditProduct />
    </Suspense>
  );
}
