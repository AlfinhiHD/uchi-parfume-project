import React, { Suspense } from "react";
import { RestockWorkspace } from "@/components/restock/RestockWorkspace";

export default function RestockBranchPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#5B6676]">Memuat restok cabang...</div>}>
      <RestockWorkspace mode="BRANCH" />
    </Suspense>
  );
}
