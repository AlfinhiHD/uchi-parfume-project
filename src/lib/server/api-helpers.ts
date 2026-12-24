import { NextResponse } from "next/server";
import { getAuthContext, type AuthenticatedContext } from "./auth";

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

export async function requireSession(): Promise<
  { ctx: AuthenticatedContext; error?: never } | { ctx?: never; error: NextResponse }
> {
  const ctx = await getAuthContext();
  if (!ctx) {
    return { error: jsonError("Sesi berakhir, silakan masuk kembali", 401) };
  }
  return { ctx };
}

export async function requireAdminSession(): Promise<
  { ctx: AuthenticatedContext; error?: never } | { ctx?: never; error: NextResponse }
> {
  const res = await requireSession();
  if (res.error) return res;
  if (res.ctx.user.role !== "ADMIN") {
    return { error: jsonError("Akses ditolak: khusus Admin", 403) };
  }
  return res;
}
