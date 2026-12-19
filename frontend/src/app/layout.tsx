import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import { AppFrame } from "@/components/AppFrame";
import { LanguageProvider } from "@/components/LanguageProvider";

const jost = Jost({
  subsets: ["latin", "cyrillic"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-jost",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600"],
  variable: "--font-cormorant",
});

export const metadata: Metadata = {
  title: "Poytaxt — Savdo majmuasi portali",
  description:
    "Do'konlar katalogi, lotin/kirill qidiruv, amaldagi aksiyalar va interaktiv qavat xaritasi.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uz" className={`${jost.variable} ${cormorant.variable}`}>
      <body className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)]">
        <LanguageProvider>
          <AppFrame>{children}</AppFrame>
        </LanguageProvider>
      </body>
    </html>
  );
}
