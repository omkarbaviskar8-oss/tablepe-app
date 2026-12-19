import type { Metadata, Viewport } from "next";
import "./globals.css";
import OfflineGuard from "@/components/OfflineGuard";

export const viewport: Viewport = {
  themeColor: "#060b18",
};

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
    <html lang="mr" style={{ backgroundColor: "#060b18" }}>
      <body className="min-h-screen" style={{ backgroundColor: "#060b18" }}>
        <OfflineGuard />
        {children}
      </body>
    </html>
  );
}
