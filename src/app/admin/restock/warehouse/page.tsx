import React, { Suspense } from "react";
import { RestockWorkspace } from "@/components/restock/RestockWorkspace";

export default function RestockWarehousePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#5B6676]">Memuat restok gudang...</div>}>
      <RestockWorkspace mode="WAREHOUSE" />
    </Suspense>
  );
}
