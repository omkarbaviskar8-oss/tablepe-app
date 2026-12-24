import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#070709",
};

export const metadata: Metadata = {
  title: "TablePe Card Admin",
  description: "Manage your TablePe Social Card links, smart reviews & live scan analytics",
  manifest: "/manifest-card-admin.json",
  icons: {
    icon: "/card-admin-icon-192.png",
    apple: "/card-admin-icon-192.png",
  },
  appleWebApp: {
    capable: true,
    title: "Card Admin",
    statusBarStyle: "black-translucent",
  },
};

export default function CardAdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
