"use client";

import React, { useEffect } from "react";
import { Printer, X } from "lucide-react";
import { formatDateTimeTable, formatRupiah } from "@/lib/domain";

export interface ReceiptTransactionData {
  id: string;
  orderCode: string;
  cashierDisplayName: string;
  totalItems: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  createdAt: string | Date;
  branch: {
    name: string;
    address: string;
  };
  items: Array<{
    id: string;
    productNameSnapshot: string;
    productTypeSnapshot: "LITER" | "BOTOL";
    unitSizeSnapshot: number;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
}

interface ReceiptPrintModalProps {
  open: boolean;
  transaction: ReceiptTransactionData | null;
  onClose: () => void;
}

function BarcodeBars({ code }: { code: string }) {
  // Deterministic monochrome Code-128 style bars for visual thermal receipt
  const bars = code.split("").flatMap((ch, idx) => {
    const v = ch.charCodeAt(0);
    return [
      { w: (v % 3) + 1, dark: true, k: `${idx}-a` },
      { w: ((v >> 2) % 2) + 1, dark: false, k: `${idx}-b` },
      { w: ((v >> 3) % 3) + 1, dark: true, k: `${idx}-c` },
      { w: 1, dark: false, k: `${idx}-d` },
    ];
  });

  let x = 4;
  const rects = bars.map((b) => {
    const el = b.dark ? (
      <rect key={b.k} x={x} y={0} width={b.w} height={32} fill="#192434" />
    ) : null;
    x += b.w;
    return el;
  });

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${x + 4} 32`}
        className="h-9 w-48"
        aria-label={`Barcode ${code}`}
      >
        {rects}
      </svg>
      <span className="mt-1 font-mono text-[11px] font-semibold tracking-wider text-[#192434]">
        {code}
      </span>
    </div>
  );
}

export function ReceiptPrintModal({
  open,
  transaction,
  onClose,
}: ReceiptPrintModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !transaction) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#192434]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Nota Pembelian Thermal"
    >
      <div className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#DCDFE5] bg-white shadow-2xl">
        <div className="no-print flex items-center justify-between border-b border-[#DCDFE5] px-5 py-3.5">
          <h2 className="font-display text-base font-bold text-[#192434]">
            Nota Pembelian (58mm / 80mm)
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup nota"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5B6676] hover:bg-[#F9FAFB] hover:text-[#192434]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto bg-[#F9FAFB] p-5">
          <div
            id="thermal-receipt-sheet"
            className="mx-auto w-full max-w-[320px] rounded-xl border border-[#DCDFE5] bg-white p-5 text-[#192434] shadow-sm"
          >
            <div className="flex flex-col items-center text-center">
              <img
                src="/images/logo.png"
                alt="UCHI Parfume"
                className="h-11 w-11 object-contain grayscale contrast-125"
              />
              <h3 className="mt-1.5 font-display text-base font-bold tracking-wide text-[#192434]">
                UCHI PERFUME
              </h3>
              <p className="text-xs font-semibold text-[#192434]">{transaction.branch.name}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#414D5D]">
                {transaction.branch.address}
              </p>
            </div>

            <div className="my-3 border-t border-dashed border-[#414D5D]" />

            <div className="space-y-1 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[#5B6676]">ID Order</span>
                <span className="font-mono font-semibold tabular-nums text-[#192434]">
                  {transaction.orderCode}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#5B6676]">Tanggal</span>
                <span className="font-mono tabular-nums text-[#192434]">
                  {formatDateTimeTable(transaction.createdAt)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#5B6676]">Kasir</span>
                <span className="font-medium text-[#192434]">
                  {transaction.cashierDisplayName}
                </span>
              </div>
            </div>

            <div className="my-3 border-t border-dashed border-[#414D5D]" />

            <div className="space-y-2 text-xs">
              {transaction.items.map((item) => (
                <div key={item.id}>
                  <div className="flex justify-between gap-2 font-medium text-[#192434]">
                    <span>
                      {item.quantity}x {item.productNameSnapshot}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatRupiah(item.lineTotal)}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#5B6676] tabular-nums">
                    @{formatRupiah(item.unitPrice)}
                    {item.productTypeSnapshot === "LITER"
                      ? ` (${item.unitSizeSnapshot} ml/unit)`
                      : " / botol"}
                  </div>
                </div>
              ))}
            </div>

            <div className="my-3 border-t border-dashed border-[#414D5D]" />

            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[#414D5D]">
                <span>Subtotal ({transaction.totalItems} item)</span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(transaction.subtotal)}
                </span>
              </div>
              {transaction.discountAmount > 0 ? (
                <div className="flex justify-between text-[#414D5D]">
                  <span>Diskon</span>
                  <span className="font-mono tabular-nums">
                    -{formatRupiah(transaction.discountAmount)}
                  </span>
                </div>
              ) : null}
              {transaction.taxAmount > 0 ? (
                <div className="flex justify-between text-[#414D5D]">
                  <span>Pajak</span>
                  <span className="font-mono tabular-nums">
                    {formatRupiah(transaction.taxAmount)}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between pt-1.5 text-sm font-bold text-[#192434]">
                <span>TOTAL BAYAR</span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(transaction.totalAmount)}
                </span>
              </div>
            </div>

            <div className="my-3 border-t border-dashed border-[#414D5D]" />

            <div className="space-y-2 text-center">
              <BarcodeBars code={transaction.orderCode} />
              <p className="text-[11px] text-[#5B6676]">
                Terima kasih telah berbelanja di UCHI Perfume.
              </p>
            </div>
          </div>
        </div>

        <div className="no-print flex items-center justify-end gap-3 border-t border-[#DCDFE5] bg-white px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-[#DCDFE5] bg-white px-5 py-2 text-sm font-medium text-[#414D5D] hover:bg-[#F9FAFB]"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#12367C]"
          >
            <Printer className="h-4 w-4" />
            Cetak Nota (58/80mm)
          </button>
        </div>
      </div>
    </div>
  );
}
