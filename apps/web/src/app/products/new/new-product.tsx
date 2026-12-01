"use client";

import { useRouter } from "next/navigation";
import { useSession } from "@/components/auth-shell";
import { ProductForm } from "@/components/product-form";
import { Alert, ButtonLink } from "@/components/ui";

export function NewProduct() {
  const { isAdmin } = useSession();
  // bfcacheId cambia en cada navegación nueva (Link / push): formulario limpio y
  // auditoría con la hora actual. Con atrás/adelante se conserva el borrador.
  const { bfcacheId } = useRouter();

  if (!isAdmin) {
    return (
      <div className="space-y-4">
        <Alert>Tu rol solo permite consultar productos.</Alert>
        <ButtonLink href="/products">Volver al listado</ButtonLink>
      </div>
    );
  }
  return <ProductForm key={bfcacheId} />;
}
