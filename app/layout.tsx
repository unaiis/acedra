import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({ variable: "--font", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Acedra · Mentor Workspace", template: "%s · Acedra" },
  description:
    "A workspace that shows NEET and JEE mentors which students need them today. Portfolio project with made-up data.",
  // Hidden from search engines until the app is finished.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={outfit.variable}>
      <body>{children}</body>
    </html>
  );
}
