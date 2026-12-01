import { ProductList } from "./product-list";

// Depende de la sesión en localStorage: no se puede prerenderizar (ver layout.tsx).
export const instant = false;

export default function ProductsPage() {
  return <ProductList />;
}
