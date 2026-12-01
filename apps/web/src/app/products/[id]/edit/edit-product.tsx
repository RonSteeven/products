"use client";

import { useSession } from "@/components/auth-shell";
import { ProductForm } from "@/components/product-form";
import { Alert, ButtonLink } from "@/components/ui";
import { useProductFromRoute } from "@/components/use-product";

export function EditProduct() {
  const { isAdmin } = useSession();
  const state = useProductFromRoute();

  if (!isAdmin) {
    return (
      <div className="space-y-4">
        <Alert>Tu rol solo permite consultar productos.</Alert>
        <ButtonLink href="/products">Volver al listado</ButtonLink>
      </div>
    );
  }
  if (state.status === "loading") {
    return <p className="text-sm text-zinc-500">Cargando producto…</p>;
  }
  if (state.status !== "ready") {
    return (
      <div className="space-y-4">
        <Alert>{state.message}</Alert>
        <ButtonLink href="/products">Volver al listado</ButtonLink>
      </div>
    );
  }
  // key: si cambia el producto, el formulario se reinicia con sus datos.
  return <ProductForm key={state.product.id} product={state.product} />;
}
