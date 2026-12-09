import type { Metadata } from "next";
import "./globals.css";
import OfflineGuard from "@/components/OfflineGuard";

export const metadata: Metadata = {
  title: "TablePe — QR Table Ordering & Hotel Dashboard",
  description: "Smart QR Table Ordering, Owner PWA Dashboard & Multi-Hotel SaaS",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon-192.png",
    apple: "/icon-192.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mr">
      <body className="min-h-screen">
        <OfflineGuard />
        {children}
      </body>
    </html>
  );
}
