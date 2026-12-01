import { Suspense } from "react";
import { ProductDetail } from "./product-detail";

// Depende de la sesión en localStorage: no se puede prerenderizar (ver layout.tsx).
export const instant = false;

export default function ProductDetailPage() {
  // useParams suspende mientras el [id] no se conoce: necesita un límite de Suspense.
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Cargando producto…</p>}>
      <ProductDetail />
    </Suspense>
  );
}
