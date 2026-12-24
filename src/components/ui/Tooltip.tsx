"use client";

import React, { useState } from "react";

interface TooltipProps {
  content: string;
  children: React.ReactNode;
}

export function Tooltip({ content, children }: TooltipProps) {
  const [open, setOpen] = useState(false);

  if (!content) return <>{children}</>;

  return (
    <div
      className="relative inline-flex max-w-full items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open ? (
        <div
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-0 z-50 mb-2 w-max max-w-xs rounded-md bg-[#192434] px-3 py-2 text-xs leading-relaxed text-white shadow-lg"
        >
          {content}
        </div>
      ) : null}
    </div>
  );
}
