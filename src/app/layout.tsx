import type { Metadata, Viewport } from "next";
import { Cinzel, Poppins } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { PwaRegister } from "@/components/PwaTools";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "600", "700", "900"],
  variable: "--font-cinzel",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VINO Game – Recevoir un souvenir du ministère",
  description:
    "VINO Game : jeux bibliques interactifs en simultané pour les membres, invités et amis de la Parole. VIE NOUVELLE – ESPÉRANCE VIVANTE (VINO-ESVI).",
  applicationName: "VINO Game",
  authors: [{ name: "Berger Guy Landry Toukpo" }],
  creator: "Berger Guy Landry Toukpo",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "VINO Game",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0a1433",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={`${cinzel.variable} ${poppins.variable}`}>
      <body className="min-h-dvh bg-[#050b1f] font-sans text-white antialiased">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
