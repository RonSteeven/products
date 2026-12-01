"use client";

import { useSession } from "@/components/auth-shell";
import { Alert, ButtonLink } from "@/components/ui";
import { useProductFromRoute } from "@/components/use-product";
import { formatUtc } from "@/lib/products";

export function ProductDetail() {
  const { isAdmin } = useSession();
  const state = useProductFromRoute();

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

  const p = state.product;
  const rows: [string, string][] = [
    ["Id", String(p.id)],
    ["UpcDescription", p.upcDescription ?? "Sin descripción"],
    ["UpcCode", p.upcCode],
    ["Categoría", p.categoryCode],
    ["SubCategoría", p.subCategoryCode],
    ["Fecha de alta", formatUtc(p.dateAdded)],
    ["Agregado por", p.addedBy],
    ["Fecha de modificación", formatUtc(p.updatedDate)],
    ["Modificado por", p.modifiedBy],
  ];

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{p.upcDescription ?? p.upcCode}</h2>
        <div className="flex gap-2">
          <ButtonLink href="/products">Volver</ButtonLink>
          {isAdmin && (
            <ButtonLink href={`/products/${p.id}/edit`} variant="primary">
              Editar
            </ButtonLink>
          )}
        </div>
      </div>
      <dl className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 bg-white text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-3 gap-4 px-4 py-2.5">
            <dt className="text-zinc-500">{label}</dt>
            <dd className="col-span-2 font-mono text-xs leading-5">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
