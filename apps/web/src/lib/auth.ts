import { apiRequest } from "./api";

/** GET /auth/login?username=...&password=... (con header X-Jwt-Secret). */
export function login(username: string, password: string): Promise<{ accessToken: string }> {
  return apiRequest("/auth/login", { query: { username, password } });
}
