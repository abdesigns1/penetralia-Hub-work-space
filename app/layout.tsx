import type { Metadata } from "next";
import { Manrope } from "next/font/google";

import { BackToTopButton } from "@/components/layout/back-to-top-button";

import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  title: "Penetralia Hub",
  description: "Workspace and studio booking platform.",
  icons: {
    icon: "/icons/pen logo 2.png",
    shortcut: "/icons/pen logo 2.png",
    apple: "/icons/Pen logo 1.png",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={manrope.variable}>
        {children}
        <BackToTopButton />
      </body>
    </html>
  );
}
