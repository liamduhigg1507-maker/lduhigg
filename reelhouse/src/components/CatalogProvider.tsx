"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { getTitle, top10Rank } from "@/lib/catalog";
import type { Catalog, Title } from "@/lib/types";

interface CatalogContextValue {
  catalog: Catalog;
  getTitle: (id: string) => Title | undefined;
  top10Rank: (id: string) => number | undefined;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

/** Hands the server-loaded catalogue to client components. */
export function CatalogProvider({ catalog, children }: { catalog: Catalog; children: ReactNode }) {
  const value = useMemo(() => {
    const byId = new Map(catalog.titles.map((t) => [t.id, t]));
    return { catalog, getTitle: (id: string) => byId.get(id) ?? getTitle(catalog, id), top10Rank: (id: string) => top10Rank(catalog, id) };
  }, [catalog]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used inside <CatalogProvider>");
  return ctx;
}
