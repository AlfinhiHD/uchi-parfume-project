"use client";

import React from "react";
import { Inbox, SearchX, RotateCcw } from "lucide-react";

interface EmptyStateProps {
  mode: "database-empty" | "search-empty";
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  onResetFilter?: () => void;
}

export function EmptyState({
  mode,
  title,
  description,
  actionLabel,
  onAction,
  onResetFilter,
}: EmptyStateProps) {
  const isSearch = mode === "search-empty";

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DCDFE5] bg-white px-6 py-12 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#E6EFFE] text-[#18469E]">
        {isSearch ? <SearchX className="h-7 w-7" /> : <Inbox className="h-7 w-7" />}
      </div>
      <h3 className="font-display text-base font-semibold text-[#192434]">
        {title ?? (isSearch ? "Data yang dicari tidak ada" : "Data masih kosong")}
      </h3>
      <p className="mt-1 max-w-md text-sm text-[#5B6676]">
        {description ??
          (isSearch
            ? "Tidak ada hasil yang cocok dengan kata kunci atau filter yang dipilih."
            : "Belum ada data yang tercatat saat ini.")}
      </p>

      {isSearch && onResetFilter ? (
        <button
          type="button"
          onClick={onResetFilter}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#18469E] bg-white px-5 py-2.5 text-sm font-medium text-[#18469E] transition hover:bg-[#E6EFFE]"
        >
          <RotateCcw className="h-4 w-4" />
          Reset Filter / Pencarian
        </button>
      ) : null}

      {!isSearch && actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#12367C]"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
