import { AuthShell } from "@/components/auth-shell";

/**
 * Las pantallas de productos dependen de la sesión guardada en localStorage
 * (requisito HU-03), que solo existe en el navegador: el servidor no puede
 * prerenderizarlas. Se excluyen de la validación de "instant navigation".
 */
export const instant = false;

export default function ProductsLayout({ children }: LayoutProps<"/products">) {
  return <AuthShell>{children}</AuthShell>;
}
