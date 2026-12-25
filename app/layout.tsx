import type { Metadata, Viewport } from "next";
import { Elsie, Jost } from "next/font/google";
import "./globals.css";

// Titres : les lettres du logo « Ahmed El Jariri »
const serif = Elsie({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--font-serif", display: "swap" });

// Textes : les lettres de « PERFUMES »
const sans = Jost({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "Ahmed El Jariri Perfumes | Parfums et coffrets, livraison au Maroc",
    template: "%s | Ahmed El Jariri",
  },
  description:
    "Ahmed El Jariri, maison de parfum marocaine : parfums femmes, hommes et unisexe, coffrets à composer. Livraison offerte partout au Maroc et paiement à la livraison.",
  openGraph: { type: "website", locale: "fr_FR", siteName: "Ahmed El Jariri Perfumes" },
};

export const viewport: Viewport = {
  themeColor: "#021a07",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
