import { BrowseProvider } from "@/components/browse/BrowseProvider";
import { Footer } from "@/components/browse/Footer";
import { Navbar } from "@/components/browse/Navbar";
import { getCatalog } from "@/server/catalog";

export default async function BrowseLayout({ children }: LayoutProps<"/browse">) {
  return (
    <BrowseProvider>
      <Navbar />
      <main className="min-h-screen overflow-x-clip">{children}</main>
      <Footer catalog={await getCatalog()} />
    </BrowseProvider>
  );
}
