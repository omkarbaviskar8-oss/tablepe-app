import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "TablePe — QR Table Ordering & Hotel Dashboard",
  description: "Smart QR Table Ordering & Hotel Dashboard",
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mr">
      <body className="min-h-screen">
        {children}
        <Script id="sw-reg" strategy="afterInteractive">{`if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js');}`}</Script>
      </body>
    </html>
  );
}
