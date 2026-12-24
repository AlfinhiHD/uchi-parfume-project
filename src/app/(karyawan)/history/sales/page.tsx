import React from "react";
import { requirePageAuth } from "@/lib/server/page-auth";
import { SalesHistoryView } from "@/components/sales/SalesHistoryView";

export default async function KaryawanSalesHistoryPage() {
  const ctx = await requirePageAuth("KARYAWAN");

  return <SalesHistoryView isAdmin={false} branches={ctx.branches} />;
}
