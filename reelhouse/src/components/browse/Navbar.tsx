"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cx } from "@/lib/format";
import { setActiveProfile, signOut, useProfiles } from "@/lib/store";
import { useCatalog } from "../CatalogProvider";
import { Avatar } from "../Avatar";
import { BellIcon, ChevronDownIcon, CloseIcon, PencilIcon, SearchIcon } from "../icons";
import { Logo } from "../Logo";
import { useBrowse } from "./BrowseProvider";

const LINKS = [
  { href: "/browse", label: "Home" },
  { href: "/browse/series", label: "Series" },
  { href: "/browse/films", label: "Films" },
  { href: "/browse/new", label: "New & Popular" },
  { href: "/browse/my-list", label: "My List" },
];

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cx(
        "fixed inset-x-0 top-0 z-40 transition-colors duration-500",
        scrolled ? "bg-[#141414]" : "bg-gradient-to-b from-black/75 to-transparent",
      )}
    >
      <nav className="flex h-16 items-center gap-4 px-[4%] lg:h-[68px] lg:gap-8" aria-label="Main">
        <Link href="/browse" className="shrink-0" aria-label="Reelhouse home">
          <span className="hidden sm:inline">
            <Logo />
          </span>
          <span className="sm:hidden">
            <Logo compact />
          </span>
        </Link>

        <ul className="hidden items-center gap-5 text-sm lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={pathname === l.href ? "page" : undefined}
                className={cx("transition hover:text-white/70", pathname === l.href ? "font-semibold text-white" : "text-[#e5e5e5]")}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <MobileMenu pathname={pathname} />

        <div className="ml-auto flex items-center gap-3 sm:gap-5">
          <SearchBox />
          <Notifications />
          <ProfileMenu />
        </div>
      </nav>
    </header>
  );
}

/** Close a popover on outside click or Escape. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

function MobileMenu({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  return (
    <div ref={ref} className="relative lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 text-sm font-semibold"
      >
        Browse <ChevronDownIcon className={cx("h-4 w-4 transition", open && "rotate-180")} />
      </button>
      {open && (
        <ul role="menu" className="absolute left-1/2 top-9 w-56 -translate-x-1/2 border-t-2 border-white bg-black/95 py-2 text-center text-sm">
          {LINKS.map((l) => (
            <li key={l.href} role="none">
              <Link
                role="menuitem"
                href={l.href}
                onClick={() => setOpen(false)}
                className={cx("block py-3 hover:bg-white/10", pathname === l.href ? "font-bold text-white" : "text-white/70")}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SearchBox() {
  const { query, setQuery } = useBrowse();
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const expanded = open || query.length > 0;

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  return (
    <div
      className={cx(
        "flex items-center border transition-all duration-300",
        expanded ? "w-[min(60vw,16rem)] border-white/85 bg-black/80 px-2" : "w-6 border-transparent",
      )}
    >
      <button type="button" aria-label="Search" onClick={() => setOpen(true)} className="shrink-0">
        <SearchIcon className="h-5 w-5 sm:h-6 sm:w-6" />
      </button>
      <input
        ref={input}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onBlur={() => !query && setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setQuery("");
            setOpen(false);
          }
        }}
        placeholder="Titles, people, genres"
        aria-label="Search titles, people and genres"
        tabIndex={expanded ? 0 : -1}
        className={cx("min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none placeholder:text-white/50 [&::-webkit-search-cancel-button]:hidden", expanded ? "ml-2" : "hidden")}
      />
      {query && (
        <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>
          <CloseIcon className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function Notifications() {
  const { openTitle, canSee } = useBrowse();
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const { catalog } = useCatalog();
  // Most recently added titles.
  const items = [...catalog.titles]
    .filter(canSee)
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
    .slice(0, 4);
  return (
    <div ref={ref} className="relative hidden sm:block">
      <button type="button" aria-label="Recently added" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="relative">
        <BellIcon className="h-6 w-6" />
      </button>
      {open && (
        <ul className="absolute right-0 top-10 w-80 border-t-2 border-white bg-black/95 text-sm shadow-2xl">
          {items.map((t) => (
            <li key={t.id} className="border-b border-white/10 last:border-0">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openTitle(t);
                }}
                className="w-full px-4 py-3 text-left hover:bg-white/10"
              >
                <p className="font-semibold">Recently Added</p>
                <p className="text-white/70">{t.name}</p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProfileMenu() {
  const { profile } = useBrowse();
  const profiles = useProfiles();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));

  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-label="Account and profiles"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5"
      >
        {profile ? <Avatar index={profile.avatar} className="h-8 w-8 rounded" /> : <span className="h-8 w-8 rounded bg-neutral-700" />}
        <ChevronDownIcon className={cx("hidden h-4 w-4 transition sm:block", open && "rotate-180")} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full w-56 pt-3">
          <div className="border border-white/15 bg-black/95 text-sm shadow-2xl">
            <ul className="space-y-1 p-3">
              {profiles
                .filter((p) => p.id !== profile?.id)
                .map((p) => (
                  <li key={p.id} role="none">
                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        setActiveProfile(p.id);
                        setOpen(false);
                        window.scrollTo({ top: 0 });
                      }}
                      className="flex w-full items-center gap-3 rounded px-1 py-1 text-left hover:underline"
                    >
                      <Avatar index={p.avatar} className="h-8 w-8 rounded" />
                      {p.name}
                    </button>
                  </li>
                ))}
              <li role="none">
                <Link role="menuitem" href="/#manage" className="flex items-center gap-3 px-1 py-1 hover:underline">
                  <PencilIcon className="mx-1.5 h-5 w-5 text-white/70" /> Manage Profiles
                </Link>
              </li>
            </ul>
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                setActiveProfile(null);
                router.push("/");
              }}
              className="w-full border-t border-white/15 px-4 py-3 text-center hover:underline"
            >
              Switch profile
            </button>
            <button
              role="menuitem"
              type="button"
              onClick={async () => {
                await signOut();
                router.push("/");
              }}
              className="w-full border-t border-white/15 px-4 py-3 text-center hover:underline"
            >
              Sign out of Reelhouse
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
