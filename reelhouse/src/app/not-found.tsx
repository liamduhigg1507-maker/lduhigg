import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Logo />
      <h1 className="mt-10 text-4xl font-bold sm:text-6xl">Lost your way?</h1>
      <p className="mt-4 max-w-md text-lg text-white/70">We couldn&apos;t find that page. There&apos;s plenty to watch on the home page.</p>
      <Link href="/browse" className="mt-8 rounded bg-white px-6 py-2.5 font-semibold text-black hover:bg-white/80">
        Reelhouse Home
      </Link>
    </main>
  );
}
