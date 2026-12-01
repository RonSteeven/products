// NEXT_PUBLIC_* se inlinea en el bundle al compilar (debe leerse de forma literal).
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";
export const JWT_SECRET = process.env.NEXT_PUBLIC_JWT_SECRET ?? "";
