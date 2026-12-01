import { NewProduct } from "./new-product";

// Depende de la sesión en localStorage: no se puede prerenderizar (ver ../layout.tsx).
export const instant = false;

export default function NewProductPage() {
  return <NewProduct />;
}
