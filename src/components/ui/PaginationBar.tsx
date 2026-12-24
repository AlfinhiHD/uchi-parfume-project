"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationBarProps {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
}

export function PaginationBar({
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  onLimitChange,
}: PaginationBarProps) {
  // SPEC.md NOTES ALL #1: Render pagination whenever total > 5
  if (total <= 5) return null;

  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);

  const pages: number[] = [];
  const maxShown = 5;
  let from = Math.max(1, page - 2);
  const to = Math.min(totalPages, from + maxShown - 1);
  if (to - from + 1 < maxShown) {
    from = Math.max(1, to - maxShown + 1);
  }
  for (let p = from; p <= to; p++) pages.push(p);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCDFE5] bg-white px-4 py-3 text-sm text-[#5B6676]">
      <div className="flex flex-wrap items-center gap-3">
        <span className="tabular-nums">
          Menampilkan <strong className="font-semibold text-[#192434]">{start}–{end}</strong> dari{" "}
          <strong className="font-semibold text-[#192434]">{total}</strong> data
        </span>
        <label className="inline-flex items-center gap-2">
          <span>Baris:</span>
          <select
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            aria-label="Jumlah baris per halaman"
            className="min-h-[36px] rounded-lg border border-[#DCDFE5] bg-white px-2.5 text-sm font-medium text-[#192434] focus:border-[#18469E] focus:outline-none"
          >
            {[5, 10, 25, 50].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          aria-label="Halaman sebelumnya"
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[#DCDFE5] bg-white px-2.5 text-[#414D5D] transition hover:bg-[#E6EFFE] hover:text-[#18469E] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg px-2.5 text-sm font-medium tabular-nums transition ${
              p === page
                ? "bg-[#18469E] text-white"
                : "border border-[#DCDFE5] bg-white text-[#414D5D] hover:bg-[#E6EFFE] hover:text-[#18469E]"
            }`}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          aria-label="Halaman berikutnya"
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[#DCDFE5] bg-white px-2.5 text-[#414D5D] transition hover:bg-[#E6EFFE] hover:text-[#18469E] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
