"use client";

import React from "react";

export function TableSkeleton({ rows = 5, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#DCDFE5] bg-white">
      <div className="grid grid-cols-6 gap-4 bg-[#BACFFC] px-4 py-3.5">
        {Array.from({ length: cols }).map((_, idx) => (
          <div key={idx} className="h-4 animate-pulse rounded bg-white/70" />
        ))}
      </div>
      <div className="divide-y divide-[#DCDFE5]">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="grid grid-cols-6 gap-4 px-4 py-4">
            {Array.from({ length: cols }).map((__, cIdx) => (
              <div key={cIdx} className="h-4 animate-pulse rounded bg-[#F1F4F9]" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-xl border border-[#DCDFE5] bg-white p-3"
        >
          <div className="aspect-[4/3] w-full animate-pulse rounded-lg bg-[#F1F4F9]" />
          <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-[#F1F4F9]" />
          <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-[#F1F4F9]" />
          <div className="mt-2 h-3 w-2/3 animate-pulse rounded bg-[#F1F4F9]" />
        </div>
      ))}
    </div>
  );
}
