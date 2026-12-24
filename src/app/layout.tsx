import type { Metadata } from "next";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "UCHI Parfume — POS & Inventory System",
    template: "%s | UCHI Parfume",
  },
  description:
    "Sistem Point of Sale, manajemen gudang pusat, distribusi stok cabang, dan laporan UCHI Parfume.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-dvh bg-[#F9FAFB] text-[#192434] antialiased">
        {children}
      </body>
    </html>
  );
}
