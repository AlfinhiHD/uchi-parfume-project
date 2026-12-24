import React from "react";
import { requirePageAuth } from "@/lib/server/page-auth";
import { AppShell } from "@/components/layout/AppShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requirePageAuth("ADMIN");

  return (
    <AppShell
      initialUser={ctx.user}
      branches={ctx.branches}
      initialActiveBranchId={ctx.activeBranchId}
    >
      {children}
    </AppShell>
  );
}
