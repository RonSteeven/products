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

export function fetchProducts(token: string): Promise<Product[]> {
  return apiRequest<Product[]>("/products", { token });
}
