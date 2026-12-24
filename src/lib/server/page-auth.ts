import { redirect } from "next/navigation";
import { getAuthContext, type AuthenticatedContext } from "./auth";

export async function requirePageAuth(
  requiredRole?: "ADMIN" | "KARYAWAN"
): Promise<AuthenticatedContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login");
  }

  if (requiredRole && ctx.user.role !== requiredRole) {
    redirect(ctx.user.role === "ADMIN" ? "/admin/dashboard" : "/pos");
  }

  if (ctx.user.role === "KARYAWAN" && !ctx.activeBranchId) {
    redirect("/login");
  }

  return ctx;
}
