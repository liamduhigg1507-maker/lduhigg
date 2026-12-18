import type { Metadata, Viewport } from "next";
import { Geist, Archivo } from "next/font/google";
import "./globals.css";

const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
// Wide, heavy display face for titles and the wordmark.
const display = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: { default: "Reelhouse", template: "%s · Reelhouse" },
  description: "A demo streaming interface built with Next.js, playing open-source films.",
};

export const viewport: Viewport = {
  themeColor: "#141414",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-AU" className={`${sans.variable} ${display.variable} antialiased`}>
      <body className="min-h-screen bg-[#141414] font-sans text-white">{children}</body>
    </html>
  );
}
