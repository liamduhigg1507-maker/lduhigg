"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useActiveProfile, useAuth } from "@/lib/store";
import type { Profile, Title } from "@/lib/types";
import { TitleModal } from "./TitleModal";

interface BrowseContextValue {
  profile: Profile | null;
  /** Kids profiles only see G and PG titles. */
  canSee: (t: Title) => boolean;
  openTitle: (t: Title) => void;
  query: string;
  setQuery: (q: string) => void;
}

const BrowseContext = createContext<BrowseContextValue | null>(null);

export function useBrowse(): BrowseContextValue {
  const ctx = useContext(BrowseContext);
  if (!ctx) throw new Error("useBrowse must be used inside <BrowseProvider>");
  return ctx;
}

const KIDS_RATINGS = new Set(["G", "PG"]);

export function BrowseProvider({ children }: { children: ReactNode }) {
  const profile = useActiveProfile();
  const { status } = useAuth();
  const router = useRouter();
  const [modalTitle, setModalTitle] = useState<Title | null>(null);
  const [query, setQuery] = useState("");

  // Signed out, or no profile chosen yet: go back to sign in / "Who's watching?".
  useEffect(() => {
    if (status === "signed-out" || (status === "ready" && !profile)) router.replace("/");
  }, [status, profile, router]);

  const canSee = useCallback((t: Title) => !profile?.kids || KIDS_RATINGS.has(t.maturity), [profile?.kids]);
  const openTitle = useCallback((t: Title) => setModalTitle(t), []);

  const value = useMemo(() => ({ profile, canSee, openTitle, query, setQuery }), [profile, canSee, openTitle, query]);

  return (
    <BrowseContext.Provider value={value}>
      {children}
      {modalTitle && <TitleModal key={modalTitle.id} title={modalTitle} onClose={() => setModalTitle(null)} onOpen={setModalTitle} />}
    </BrowseContext.Provider>
  );
}
