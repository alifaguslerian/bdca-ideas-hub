import type { Metadata, Viewport } from "next";
import { DM_Sans, Outfit } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
  preload: true,
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-outfit",
  display: "swap",
  preload: true,
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://ideas.bidarcyberarmy.org";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "BDCA Ideas Hub — Bina Darma Cyber Army",
  description:
    "Papan aspirasi dan pemetaan gagasan interaktif Bina Darma Cyber Army (BDCA) berbasis visualisasi node-graph dan wave-bubble.",
  keywords: [
    "BDCA",
    "Bina Darma Cyber Army",
    "Ideas Hub",
    "Papan Aspirasi",
    "Node Graph",
  ],
  openGraph: {
    title: "BDCA Ideas Hub — Bina Darma Cyber Army",
    description:
      "Ruang kolaborasi dan pemetaan ide interaktif anggota Bina Darma Cyber Army.",
    url: "/",
    siteName: "BDCA Ideas Hub",
    type: "website",
    locale: "id_ID",
    images: [
      {
        url: "/images/bdca-logo-full.jpg",
        width: 1200,
        height: 630,
        alt: "BDCA Ideas Hub — Bina Darma Cyber Army",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BDCA Ideas Hub — Bina Darma Cyber Army",
    description:
      "Ruang kolaborasi dan pemetaan ide interaktif anggota Bina Darma Cyber Army.",
    images: ["/images/bdca-logo-full.jpg"],
  },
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
