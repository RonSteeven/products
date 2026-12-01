import { API_URL, JWT_SECRET } from "./config";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Errores por campo devueltos por la API (400 / 409). */
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface RequestOptions {
  method?: Method;
  token?: string | null;
  query?: Record<string, string>;
  body?: object;
}

/**
 * Cliente de la API según el enunciado:
 * - Siempre envía X-Jwt-Secret.
 * - GET: token en "Authorization: Bearer".
 * - Crear/editar/eliminar: token en el body (campo "token").
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", token, query, body } = options;
  const url = new URL(path, API_URL);
  for (const [key, value] of Object.entries(query ?? {})) url.searchParams.set(key, value);

  const headers: Record<string, string> = { "X-Jwt-Secret": JWT_SECRET };
  let payload: string | undefined;

  if (method === "GET") {
    if (token) headers.Authorization = `Bearer ${token}`;
  } else {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify({ ...body, ...(token ? { token } : {}) });
  }

  let response: Response;
  try {
    response = await fetch(url, { method, headers, body: payload, cache: "no-store" });
  } catch {
    throw new ApiError(0, `No se pudo conectar con la API (${API_URL})`);
  }

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const { message, fieldErrors } = parseError(data, response.status);
    throw new ApiError(response.status, message, fieldErrors);
  }
  return data as T;
}

function parseError(
  data: unknown,
  status: number,
): { message: string; fieldErrors: Record<string, string> } {
  const body = (data ?? {}) as { message?: unknown; detail?: unknown; errors?: unknown };
  let message = `Error ${status} de la API`;
  if (Array.isArray(body.message)) message = body.message.join(". ");
  else if (typeof body.message === "string") message = body.message;
  // Errores inesperados: la API incluye el detalle técnico (HU-02 #10).
  if (typeof body.detail === "string" && body.detail) message += ` — ${body.detail}`;

  const fieldErrors =
    body.errors && typeof body.errors === "object"
      ? (body.errors as Record<string, string>)
      : {};
  return { message, fieldErrors };
}
