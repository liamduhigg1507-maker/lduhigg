import type { Metadata, Viewport } from "next";
import { Geist, Archivo } from "next/font/google";
import { CatalogProvider } from "@/components/CatalogProvider";
import { getCatalog } from "@/server/catalog";
import "./globals.css";

const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
// Wide, heavy display face for titles and the wordmark.
const display = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: { default: "Reelhouse", template: "%s · Reelhouse" },
  description: "Stream classic public-domain films, documentaries, animation and series, legally and free.",
};

export const viewport: Viewport = {
  themeColor: "#141414",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const catalog = await getCatalog();
  return (
    <html lang="en-AU" className={`${sans.variable} ${display.variable} antialiased`}>
      <body className="min-h-screen bg-[#141414] font-sans text-white">
        <CatalogProvider catalog={catalog}>{children}</CatalogProvider>
      </body>
    </html>
  );
}
