import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/server/auth";
import { selectBranchSchema } from "@/lib/validators";
import { jsonError, requireSession } from "@/lib/server/api-helpers";

export async function POST(req: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = selectBranchSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Cabang tidak valid", 400);
  }

  const branch = auth.ctx.branches.find((b) => b.id === parsed.data.branchId);
  if (!branch) {
    return jsonError("Anda tidak memiliki akses ke cabang tersebut", 403);
  }

  await setSessionCookie({
    userId: auth.ctx.user.id,
    role: auth.ctx.user.role,
    activeBranchId: branch.id,
    rememberMe: auth.ctx.rememberMe,
  });

  return NextResponse.json({
    activeBranchId: branch.id,
    branch,
    redirectTo: auth.ctx.user.role === "ADMIN" ? "/admin/pos" : "/pos",
  });
}
