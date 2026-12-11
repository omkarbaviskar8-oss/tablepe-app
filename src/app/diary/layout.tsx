import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "TablePe Diary — दुकान हिशोब व उधार खाते",
  description: "दुकानदारांसाठी रोजचा हिशोब, माल खरेदी, उधार खाते आणि Google Sheet बॅकअप अ‍ॅप",
  manifest: "/manifest-diary.json",
  icons: {
    icon: "/diary-icon-192.png",
    apple: "/diary-icon-192.png",
  },
};

export default function DiaryLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
