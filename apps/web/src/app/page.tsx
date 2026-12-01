import { redirect } from "next/navigation";

/** La entrada lleva al listado; si no hay sesión, el listado manda al login. */
export default function Home() {
  redirect("/products");
}
