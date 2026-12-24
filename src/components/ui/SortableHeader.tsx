"use client";

import React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

interface SortableHeaderProps {
  label: string;
  field: string;
  activeSortBy: string;
  activeSortDir: "asc" | "desc";
  onSort: (field: string) => void;
  align?: "left" | "right" | "center";
}

export function SortableHeader({
  label,
  field,
  activeSortBy,
  activeSortDir,
  onSort,
  align = "left",
}: SortableHeaderProps) {
  const isActive = activeSortBy === field;

  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className={`inline-flex items-center gap-1.5 font-semibold text-[#192434] transition hover:text-[#18469E] ${
        align === "right" ? "ml-auto" : align === "center" ? "mx-auto" : ""
      }`}
    >
      <span>{label}</span>
      {isActive ? (
        activeSortDir === "asc" ? (
          <ArrowUp className="h-3.5 w-3.5 text-[#18469E]" />
        ) : (
          <ArrowDown className="h-3.5 w-3.5 text-[#18469E]" />
        )
      ) : (
        <ArrowUpDown className="h-3.5 w-3.5 text-[#5B6676]" />
      )}
    </button>
  );
}
