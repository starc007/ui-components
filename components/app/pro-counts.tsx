"use client";

import { createContext, type ReactNode, useContext } from "react";

export interface ProCounts {
  /** Web blocks, pages and components, variants included. */
  blocks: number;
  /** React Native blocks, screens and app templates. */
  mobile: number;
}

/** Shown when pro.beui.dev can't be reached during a build. */
export const FALLBACK_PRO_COUNTS: ProCounts = { blocks: 380, mobile: 80 };

const ProCountsContext = createContext<ProCounts>(FALLBACK_PRO_COUNTS);

/** Gives Pro copy the counts the layout read from beUI Pro at build time. */
export function ProCountsProvider({ counts, children }: { counts: ProCounts; children: ReactNode }) {
  return <ProCountsContext.Provider value={counts}>{children}</ProCountsContext.Provider>;
}

/** What beUI Pro includes, for "{count}+" copy. */
export function useProCounts() {
  return useContext(ProCountsContext);
}
