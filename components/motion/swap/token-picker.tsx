"use client";

import { Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { SPRING_PANEL } from "@/lib/ease";
import { useFocusTrap } from "@/lib/hooks/use-focus-trap";
import { useOnOpen } from "@/lib/hooks/use-on-open";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { EASE } from "./constants";
import { type SwapMessages, swapMessages } from "./messages";
import { ChainChip, TokenDot } from "./token-badges";
import type { Chain, Token, TokenSide } from "./types";
import { formatAmount } from "./utils";

export function TokenPicker({
  open,
  side,
  chains,
  tokens,
  selectedId,
  onPick,
  onClose,
  reduce,
  labels,
}: {
  open: boolean;
  side: TokenSide | null;
  chains: Chain[];
  tokens: Token[];
  selectedId: string;
  onPick: (id: string) => void;
  onClose: () => void;
  reduce: boolean;
  labels?: Partial<SwapMessages>;
}) {
  const t = useMessages("swap", swapMessages, labels);
  const [chainFilter, setChainFilter] = useState("all");
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useOnOpen(open, () => setQ(""));
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() =>
      inputRef.current?.focus({ preventScroll: true }),
    );
    return () => cancelAnimationFrame(frame);
  }, [open]);

  // A modal sheet: Tab stays inside, Escape closes, focus returns to the
  // token button that opened it.
  useFocusTrap(open, sheetRef, { onEscape: onClose });

  const popular = useMemo(
    () => tokens.filter((token) => token.popular).slice(0, 6),
    [tokens],
  );
  const chainById = useMemo(
    () => new Map(chains.map((chain) => [chain.id, chain])),
    [chains],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = tokens.filter((token) => {
      if (chainFilter !== "all" && token.chainId !== chainFilter) return false;
      if (!needle) return true;
      const chain = chainById.get(token.chainId);
      return [token.symbol, token.name, chain?.name, token.address].some((h) =>
        h?.toLowerCase().includes(needle),
      );
    });
    // The unfiltered list is headed "Trending": lead with those tokens, the
    // rest after in their given order (sort is stable).
    return !needle && chainFilter === "all"
      ? list.sort((a, b) => Number(Boolean(b.trending)) - Number(Boolean(a.trending)))
      : list;
  }, [q, chainFilter, tokens, chainById]);

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.button
            key="backdrop"
            type="button"
            aria-label={t("close")}
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="absolute inset-0 z-10 cursor-default bg-background/40 backdrop-blur-sm"
          />

          <motion.div
            key="sheet"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: "100%" }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: "100%" }}
            transition={
              reduce ? { duration: 0.18, ease: EASE } : SPRING_PANEL
            }
            ref={sheetRef}
            tabIndex={-1}
            className="absolute inset-x-0 bottom-0 z-20 flex max-h-[92%] flex-col rounded-t-2xl border-t border-border bg-card shadow-2xl outline-none"
            role="dialog"
            aria-modal="true"
            aria-label={t(side === "from" ? "selectFromToken" : "selectToToken")}
          >
            <div className="flex justify-center pb-1 pt-2.5">
              <span className="h-1 w-9 rounded-full bg-muted" />
            </div>

            <div className="flex items-center gap-2 border-b border-border px-4 pb-3">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label={t("close")}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden flex items-center gap-1.5 overflow-x-auto border-b border-border px-3 py-5">
              <ChainChip
                active={chainFilter === "all"}
                onClick={() => setChainFilter("all")}
                label={t("allChains")}
              />
              {chains.map((c) => (
                <ChainChip
                  key={c.id}
                  active={chainFilter === c.id}
                  onClick={() => setChainFilter(c.id)}
                  chain={c}
                />
              ))}
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-4 pt-3">
              {!q && chainFilter === "all" ? (
                <>
                  <p className="px-1 pb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {t("popular")}
                  </p>
                  <div className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden flex items-center gap-1.5 overflow-x-auto pb-3">
                    {popular.map((token) => {
                      const chain = chainById.get(token.chainId);
                      if (!chain) return null;
                      return (
                        <button
                          key={token.id}
                          type="button"
                          onClick={() => onPick(token.id)}
                          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-background/50 py-1 pl-1 pr-3 text-sm font-medium text-foreground transition-transform hover:border-border active:scale-[0.97]"
                        >
                          <TokenDot token={token} chain={chain} size={22} />
                          {token.symbol}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : null}

              <p className="px-1 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {q
                  ? t("results")
                  : chainFilter === "all"
                    ? t("trending")
                    : t("tokens")}
              </p>
              <ul className="flex flex-col gap-0.5">
                {filtered.length === 0 ? (
                  <li className="py-8 text-center text-xs text-muted-foreground">
                    {t("empty")}
                  </li>
                ) : null}
                {filtered.map((token) => {
                  const chain = chainById.get(token.chainId);
                  if (!chain) return null;
                  const active = token.id === selectedId;
                  return (
                    <li key={token.id}>
                      <button
                        type="button"
                        onClick={() => onPick(token.id)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-full px-3 py-2 text-left transition-colors active:scale-[0.97]",
                          active
                            ? "bg-muted/60"
                            : "hover:bg-muted/60",
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <TokenDot token={token} chain={chain} size={32} />
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate text-sm font-medium text-foreground">
                              {token.name}
                            </span>
                            <span className="truncate text-[11px] text-muted-foreground">
                              {token.symbol} · {chain.name}
                            </span>
                          </span>
                        </span>
                        <span className="shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                          {token.address ??
                            (token.balance ? formatAmount(token.balance) : "")}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}
