import type { Product } from '../catalog/entities/product.entity.js';

/** Fecha UTC ISO 8601 sin milisegundos: 2026-01-15T14:30:00Z. */
export function toIsoUtc(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export interface ProductResponse {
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

export function toProductResponse(product: Product): ProductResponse {
  return {
    id: product.id,
    upcCode: product.upcCode,
    upcDescription: product.upcDescription,
    categoryCode: product.categoryCode,
    subCategoryCode: product.subcategoryCode,
    dateAdded: toIsoUtc(product.dateAdded),
    updatedDate: toIsoUtc(product.updatedDate),
    addedBy: product.addedBy,
    modifiedBy: product.modifiedBy,
  };
}
