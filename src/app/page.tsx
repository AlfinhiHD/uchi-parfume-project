import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/server/auth";

export default async function HomePage() {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login");
  }
  if (ctx.user.role === "ADMIN") {
    redirect("/admin/dashboard");
  }
  if (ctx.activeBranchId) {
    redirect("/pos");
  }
  redirect("/login");
}
