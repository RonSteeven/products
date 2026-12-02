import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión · Catálogo de Productos UPC",
};

/** Server Component: solo el marco estático; la interactividad vive en <LoginForm />. */
export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-lg border border-zinc-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold">Catálogo de Productos UPC</h1>
        <p className="mt-1 text-sm text-zinc-500">Inicia sesión para continuar</p>
        <LoginForm />
      </div>
    </main>
  );
}
