"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { useSession } from "@/components/auth-shell";
import { Alert, Button, ButtonLink } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { setFlash } from "@/lib/flash";
import {
  type Category,
  createProduct,
  fetchCategories,
  fetchProducts,
  fetchSubcategories,
  formatUtc,
  nowIsoUtc,
  type Product,
  type ProductInput,
  type Subcategory,
  updateProduct,
} from "@/lib/products";

type Fields = Pick<ProductInput, "upcDescription" | "upcCode" | "categoryCode" | "subCategoryCode">;
type FieldErrors = Partial<Record<keyof ProductInput, string>>;

const UPC_RE = /^[0-9]{12}$/;

/** Validación del Front (la API vuelve a validar y responde 400 / 409). */
function validate(fields: Fields): FieldErrors {
  const errors: FieldErrors = {};
  if (!fields.upcCode.trim()) errors.upcCode = "El UpcCode es obligatorio.";
  else if (!UPC_RE.test(fields.upcCode)) errors.upcCode = "El UpcCode debe tener exactamente 12 dígitos.";
  if (!fields.categoryCode) errors.categoryCode = "La Categoría es obligatoria.";
  if (!fields.subCategoryCode) errors.subCategoryCode = "La SubCategoría es obligatoria.";
  return errors;
}

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const { token, user, logout } = useSession();
  const isEdit = product !== undefined;

  const [fields, setFields] = useState<Fields>({
    upcDescription: product?.upcDescription ?? "",
    upcCode: product?.upcCode ?? "",
    categoryCode: product?.categoryCode ?? "",
    subCategoryCode: product?.subCategoryCode ?? "",
  });

  // Auditoría: se calcula al abrir el formulario y se envía tal como se muestra (HU-02 #7).
  const [audit] = useState(() => {
    const now = nowIsoUtc();
    return {
      dateAdded: product?.dateAdded ?? now,
      addedBy: product?.addedBy ?? user.username,
      updatedDate: now,
      modifiedBy: user.username,
    };
  });

  const [categories, setCategories] = useState<Category[] | null>(null);
  const [subcategories, setSubcategories] = useState<{ category: string; items: Subcategory[] } | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCategories(token)
      .then(setCategories)
      .catch((err: unknown) => handleApiError(err));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Al cambiar la Categoría se recargan sus SubCategorías (HU-E3).
  useEffect(() => {
    if (!fields.categoryCode) return;
    let cancelled = false;
    fetchSubcategories(token, fields.categoryCode)
      .then((items) => !cancelled && setSubcategories({ category: fields.categoryCode, items }))
      .catch((err: unknown) => !cancelled && handleApiError(err));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, fields.categoryCode]);

  const subcategoryOptions =
    subcategories && subcategories.category === fields.categoryCode ? subcategories.items : null;

  function handleApiError(err: unknown) {
    if (err instanceof ApiError && err.status === 401) return logout();
    if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
      setErrors(err.fieldErrors as FieldErrors);
      setFormError("Revisa los campos marcados.");
      return;
    }
    setFormError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
  }

  function update<K extends keyof Fields>(key: K, value: Fields[K]) {
    setFields((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function changeCategory(categoryCode: string) {
    // Limpia la SubCategoría elegida: la anterior no pertenece a la nueva Categoría.
    setFields((f) => ({ ...f, categoryCode, subCategoryCode: "" }));
    setErrors((e) => ({ ...e, categoryCode: undefined, subCategoryCode: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const found = validate(fields);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError("Revisa los campos marcados.");
      return;
    }

    setSaving(true);
    try {
      // Aviso rápido de UPC duplicado con el listado completo (HU-02 #5).
      const all = await fetchProducts(token);
      if (all.some((p) => p.upcCode === fields.upcCode && p.id !== product?.id)) {
        setErrors({ upcCode: `El UpcCode ${fields.upcCode} ya existe en el catálogo.` });
        setFormError("Revisa los campos marcados.");
        return;
      }

      const input: ProductInput = {
        ...fields,
        upcDescription: fields.upcDescription?.trim() ? fields.upcDescription : null,
        ...audit,
      };
      const saved = isEdit
        ? await updateProduct(token, product.id, input)
        : await createProduct(token, input);

      const name = saved.upcDescription ?? saved.upcCode;
      setFlash(isEdit ? `Producto "${name}" actualizado.` : `Producto "${name}" creado.`);
      router.push("/products");
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-2xl space-y-5">
      <h2 className="text-lg font-semibold">{isEdit ? "Editar producto" : "Nuevo producto"}</h2>

      {formError && <Alert>{formError}</Alert>}

      <Field label="UpcDescription" htmlFor="upcDescription" error={errors.upcDescription}>
        <input
          id="upcDescription"
          value={fields.upcDescription ?? ""}
          onChange={(e) => update("upcDescription", e.target.value)}
          maxLength={255}
          className={inputClass(errors.upcDescription)}
        />
      </Field>

      <Field label="UpcCode" htmlFor="upcCode" required error={errors.upcCode} hint="12 dígitos">
        <input
          id="upcCode"
          inputMode="numeric"
          value={fields.upcCode}
          onChange={(e) => update("upcCode", e.target.value)}
          maxLength={12}
          className={`${inputClass(errors.upcCode)} font-mono`}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Categoría" htmlFor="categoryCode" required error={errors.categoryCode}>
          <select
            id="categoryCode"
            value={fields.categoryCode}
            onChange={(e) => changeCategory(e.target.value)}
            disabled={!categories}
            className={inputClass(errors.categoryCode)}
          >
            <option value="">{categories ? "Selecciona una categoría" : "Cargando…"}</option>
            {categories?.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name ? `${c.code} — ${c.name}` : c.code}
              </option>
            ))}
          </select>
        </Field>

        <Field label="SubCategoría" htmlFor="subCategoryCode" required error={errors.subCategoryCode}>
          <select
            id="subCategoryCode"
            value={fields.subCategoryCode}
            onChange={(e) => update("subCategoryCode", e.target.value)}
            disabled={!fields.categoryCode || !subcategoryOptions}
            className={inputClass(errors.subCategoryCode)}
          >
            <option value="">
              {!fields.categoryCode
                ? "Primero elige una categoría"
                : subcategoryOptions
                  ? "Selecciona una subcategoría"
                  : "Cargando…"}
            </option>
            {subcategoryOptions?.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name ? `${s.code} — ${s.name}` : s.code}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <fieldset className="grid gap-x-5 gap-y-3 rounded-lg border border-zinc-200 bg-white p-4 text-sm sm:grid-cols-2">
        <legend className="px-1 text-xs font-medium uppercase text-zinc-500">Auditoría</legend>
        <ReadOnly label="Fecha de alta" value={formatUtc(audit.dateAdded)} error={errors.dateAdded} />
        <ReadOnly label="Agregado por" value={audit.addedBy} error={errors.addedBy} />
        <ReadOnly label="Fecha de modificación" value={formatUtc(audit.updatedDate)} error={errors.updatedDate} />
        <ReadOnly label="Modificado por" value={audit.modifiedBy} error={errors.modifiedBy} />
      </fieldset>

      <div className="flex gap-3">
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear producto"}
        </Button>
        <ButtonLink href={isEdit ? `/products/${product.id}` : "/products"}>Cancelar</ButtonLink>
      </div>
    </form>
  );
}

function inputClass(error?: string): string {
  return `mt-1 w-full rounded-md border px-3 py-2 text-sm outline-none focus:border-zinc-900 disabled:bg-zinc-100 ${
    error ? "border-red-400" : "border-zinc-300"
  }`;
}

function Field(props: {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={props.htmlFor} className="block text-sm font-medium">
        {props.label}
        {props.required && <span className="text-red-600"> *</span>}
        {props.hint && <span className="ml-2 font-normal text-zinc-500">{props.hint}</span>}
      </label>
      {props.children}
      {props.error && (
        <p id={`${props.htmlFor}-error`} className="mt-1 text-sm text-red-700">
          {props.error}
        </p>
      )}
    </div>
  );
}

function ReadOnly({ label, value, error }: { label: string; value: string; error?: string }) {
  return (
    <div>
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="font-mono text-xs">{value}</div>
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}
