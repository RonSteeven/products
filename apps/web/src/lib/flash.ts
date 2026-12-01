/** Mensaje de confirmación que sobrevive a una navegación (ej. "Producto creado"). */
const KEY = "flash";

export function setFlash(message: string): void {
  try {
    window.sessionStorage.setItem(KEY, message);
  } catch {
    // sin sessionStorage simplemente no se muestra
  }
}

export function peekFlash(): string | null {
  try {
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function clearFlash(): void {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // ignorar
  }
}
