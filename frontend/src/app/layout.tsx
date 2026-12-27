import type { Metadata } from "next";
import { Jost } from "next/font/google";
import "./globals.css";
import { AppFrame } from "@/components/AppFrame";
import { LanguageProvider } from "@/components/LanguageProvider";

const jost = Jost({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jost",
});

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://poytaxt-mall-portal-demo.vercel.app"
).replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Poytaxt — Savdo majmuasi portali",
  description:
    "Do'konlar katalogi, lotin/kirill qidiruv, amaldagi aksiyalar va interaktiv 2D/3D qavat xaritasi.",
  openGraph: {
    title: "Poytaxt — Savdo majmuasi portali",
    description:
      "Toshkent markazidagi savdo majmuasi: 26 ta do'kon, 40 ta mahsulot, 2D/3D xarita va Telegram Mini App.",
    url: SITE_URL,
    siteName: "Poytaxt Savdo Majmuasi",
    locale: "uz_UZ",
    type: "website",
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "ShoppingCenter",
  name: "«Poytaxt» Savdo Majmuasi",
  url: SITE_URL,
  openingHours: "Mo-Su 08:00-24:00",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Toshkent",
    addressCountry: "UZ",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uz" className={jost.variable}>
      <body className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
        <LanguageProvider>
          <AppFrame>{children}</AppFrame>
        </LanguageProvider>
      </body>
    </html>
  );
}
