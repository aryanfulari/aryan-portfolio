import type { Metadata } from "next";
import {
  JetBrains_Mono,
  Noto_Sans_Devanagari,
  Noto_Sans_Kannada,
  Space_Grotesk,
  Syne,
} from "next/font/google";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "600"],
});

const notoKannada = Noto_Sans_Kannada({
  variable: "--font-kannada",
  subsets: ["kannada"],
  weight: ["400", "600"],
});

export const metadata: Metadata = {
  title: "Aryan Fulari",
  description:
    "Portfolio of Aryan Fulari — B.Tech IT student at AISSMS IOIT, Pune building AI/ML pipelines, full-stack systems, and exploring astronomy & space science.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-palette="amber" suppressHydrationWarning className="scroll-smooth">
      <body
        className={`${syne.variable} ${jetbrainsMono.variable} ${spaceGrotesk.variable} ${notoDevanagari.variable} ${notoKannada.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
