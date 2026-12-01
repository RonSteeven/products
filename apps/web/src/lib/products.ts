import { apiRequest } from "./api";

export interface Product {
  id: number;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

/** Lo que envía el formulario (incluye la auditoría tal como se ve en pantalla). */
export type ProductInput = Omit<Product, "id">;

export interface Category {
  code: string;
  name: string | null;
}

export interface Subcategory {
  code: string;
  categoryCode: string;
  name: string | null;
}

export function fetchProducts(token: string): Promise<Product[]> {
  return apiRequest<Product[]>("/products", { token });
}

export function fetchProduct(token: string, id: string | number): Promise<Product> {
  return apiRequest<Product>(`/products/${encodeURIComponent(id)}`, { token });
}

export function createProduct(token: string, input: ProductInput): Promise<Product> {
  return apiRequest<Product>("/products", { method: "POST", token, body: input });
}

export function updateProduct(token: string, id: number, input: ProductInput): Promise<Product> {
  return apiRequest<Product>(`/products/${id}`, { method: "PUT", token, body: input });
}

export function deleteProduct(token: string, id: number): Promise<Product> {
  return apiRequest<Product>(`/products/${id}`, { method: "DELETE", token });
}

export function fetchCategories(token: string): Promise<Category[]> {
  return apiRequest<Category[]>("/categories", { token });
}

export function fetchSubcategories(token: string, categoryCode: string): Promise<Subcategory[]> {
  return apiRequest<Subcategory[]>(
    `/categories/${encodeURIComponent(categoryCode)}/subcategories`,
    { token },
  );
}

/** Fecha actual en UTC ISO 8601 sin milisegundos (2026-01-15T14:30:00Z). */
export function nowIsoUtc(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

/** "2026-01-15T14:30:00Z" → "2026-01-15 14:30:00 UTC" (sin convertir de zona). */
export function formatUtc(iso: string): string {
  return iso.replace("T", " ").replace("Z", " UTC");
}
