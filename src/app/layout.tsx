import type { Metadata, Viewport } from "next";
import { DM_Sans, Outfit } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BDCA Ideas Hub — Bina Darma Cyber Army",
  description:
    "Ruang eksplorasi dan pemetaan gagasan interaktif Bina Darma Cyber Army (BDCA).",
  icons: {
    icon: "/images/bdca-logo-icon.jpg",
    apple: "/images/bdca-logo-icon.jpg",
  },
};

export const viewport: Viewport = {
  themeColor: "#F6F9FE",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${dmSans.variable} ${outfit.variable}`}>
      <body className="min-h-[100dvh] bg-[#F6F9FE] text-[#0E2957] antialiased">
        {children}
      </body>
    </html>
  );
}
