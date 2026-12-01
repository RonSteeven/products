import { API_URL, JWT_SECRET } from "./config";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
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
  body?: Record<string, unknown>;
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
  if (!response.ok) throw new ApiError(response.status, errorMessage(data, response.status));
  return data as T;
}

function errorMessage(data: unknown, status: number): string {
  const message = (data as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) return message.join(". ");
  if (typeof message === "string") return message;
  return `Error ${status} de la API`;
}
