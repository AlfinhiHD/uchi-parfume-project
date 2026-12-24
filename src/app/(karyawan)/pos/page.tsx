import React from "react";
import { requirePageAuth } from "@/lib/server/page-auth";
import { PosWorkspace } from "@/components/pos/PosWorkspace";

export default async function KaryawanPosPage() {
  const ctx = await requirePageAuth("KARYAWAN");
  const initialBranchId = ctx.activeBranchId ?? ctx.branches[0]?.id ?? "";

  return (
    <PosWorkspace
      user={{ id: ctx.user.id, name: ctx.user.name, role: ctx.user.role }}
      branches={ctx.branches}
      initialBranchId={initialBranchId}
    />
  );
}
