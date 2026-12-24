import React from "react";
import { requirePageAuth } from "@/lib/server/page-auth";
import { SalesHistoryView } from "@/components/sales/SalesHistoryView";

export default async function AdminSalesHistoryPage() {
  const ctx = await requirePageAuth("ADMIN");

  return <SalesHistoryView isAdmin={true} branches={ctx.branches} />;
}
