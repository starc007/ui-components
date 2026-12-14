"use client";

import { Bookmark } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ReactNode, useId, useState } from "react";
import { EASE_OUT, SPRING_PRESS } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ActionSwapText } from "./action-swap";
import { Tooltip } from "./tooltip";

/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const predictionMarketCardMessages = {
	payoutHint:
		"Potential payout per $1 if this outcome wins, including your stake. Before fees; based on the displayed price.",
	payoutFor: "Potential payout for {outcome}",
	volume: "{volume} vol.",
	bookmark: "Bookmark {title}",
	trade: "Trade {outcome} at {percent}%",
	percent: "{percent}%",
	yes: "Yes",
	no: "No",
};

export type PredictionMarketCardMessages = typeof predictionMarketCardMessages;

export interface PredictionMarketCardOutcome {
	/** Unique key, sent back as `outcomeId` when the outcome is picked. */
	id: string;
	/** Outcome name shown in the row and the trade button's accessible name. */
	label: string;
	/** Probability between 0 and 1. */
	probability: number;
	/** Image or icon shown in a round frame before the label. */
	icon?: ReactNode;
	/** Optional team color for the compact probability line. */
	color?: string;
}

export interface PredictionMarketCardSelection {
	/** The `id` of the outcome that was picked. */
	outcomeId: string;
	/** The side picked: the button's own label, "yes" on the 1st, 3rd, … outcome and "no" on the others. */
	side: "yes" | "no";
}

export interface PredictionMarketCardProps {
	/** Market question shown as the card heading. */
	title: string;
	/** Image or icon shown in a round frame beside the title. */
	icon?: ReactNode;
	/** Category label shown under the title, after the status. */
	category?: string;
	/** Preformatted trading volume shown in the footer, e.g. "$2.4M". */
	volume: string;
	/** Chronological volume samples for the optional footer sparkline. */
	volumeHistory?: number[];
	/** A scheduled time or live match status. */
	status?: string;
	/** Show the status in red with a dot, for a match in progress. Default: false */
	live?: boolean;
	/** Outcomes listed with their probability, payout and trade button. */
	outcomes: PredictionMarketCardOutcome[];
	/** Called on each outcome CTA click; the card keeps no selected state. */
	onOutcomeClick?: (value: PredictionMarketCardSelection) => void;
	/** Whether the market is bookmarked, for controlled use. */
	bookmarked?: boolean;
	/** The initial bookmark state when uncontrolled. Default: false */
	defaultBookmarked?: boolean;
	/** Called with the new state when the bookmark button is pressed. */
	onBookmarkChange?: (bookmarked: boolean) => void;
	/** Override any built-in string. */
	labels?: Partial<PredictionMarketCardMessages>;
	/** Classes merged onto the root element. */
	className?: string;
}

function probability(value: number) {
	return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

/** A listing surface with outcome CTAs and an independent bookmark toggle. */
export function PredictionMarketCard({
	title,
	icon,
	category,
	volume,
	volumeHistory,
	status,
	live = false,
	outcomes,
	onOutcomeClick,
	bookmarked,
	defaultBookmarked = false,
	onBookmarkChange,
	labels,
	className,
}: PredictionMarketCardProps) {
	const t = useMessages(
		"predictionMarketCard",
		predictionMarketCardMessages,
		labels,
	);
	const titleId = useId();
	const chartId = useId();
	const samples = volumeHistory?.filter(Number.isFinite) ?? [];
	const low = Math.min(...samples);
	const range = Math.max(...samples) - low;
	const chartPoints =
		samples.length > 1
			? samples
					.map(
						(sample, index) =>
							`${2 + (index / (samples.length - 1)) * 44},${18 - (range ? (sample - low) / range : 0.5) * 14}`,
					)
					.join(" ")
			: null;
	const reduce = useReducedMotion();
	const [internalBookmark, setInternalBookmark] = useState(defaultBookmarked);
	const saved = bookmarked ?? internalBookmark;

	return (
		<article
			aria-labelledby={titleId}
			className={cn(
				"flex h-full w-full min-w-0 flex-col overflow-hidden rounded-3xl bg-card text-foreground",
				className,
			)}
		>
			<header className="flex shrink-0 items-center gap-3 px-4 py-3">
				{icon && (
					<div
						aria-hidden
						className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-background text-foreground"
					>
						{icon}
					</div>
				)}
				<div className="min-w-0 flex-1">
					<h3
						id={titleId}
						className="break-words font-display text-base font-medium leading-snug tracking-tight"
					>
						{title}
					</h3>
					<p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
						{status && (
							<span
								className={cn(
									"inline-flex items-center gap-1.5",
									live && "text-rose-500",
								)}
							>
								{live && (
									<span
										aria-hidden
										className="size-1.5 rounded-full bg-current"
									/>
								)}
								{status}
							</span>
						)}
						{status && category && <span aria-hidden>·</span>}
						{category && <span>{category}</span>}
					</p>
				</div>
			</header>

			<div className="mx-2 mb-2 flex flex-1 flex-col rounded-2xl bg-background px-4 py-3">
				<div className="flex flex-1 flex-col justify-center gap-3">
					{outcomes.map((outcome, index) => (
						<div key={outcome.id} className="space-y-1">
							<div className="flex min-h-10 items-center gap-2">
								{outcome.icon && (
									<span
										aria-hidden
										className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted"
									>
										{outcome.icon}
									</span>
								)}
								<span className="min-w-0 flex-1 break-words text-sm font-medium">
									{outcome.label}
								</span>
								<Tooltip
									content={t("payoutHint")}
									className="w-44 whitespace-normal text-center leading-relaxed"
								>
									<button
										type="button"
										aria-label={t("payoutFor", { outcome: outcome.label })}
										className="-mx-2 shrink-0 rounded-full px-2 py-2 text-sm tabular-nums text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
									>
										{probability(outcome.probability) > 0
											? `${(1 / probability(outcome.probability)).toFixed(1)}×`
											: "–"}
									</button>
								</Tooltip>
								<MarketOddsButton
									positive={index % 2 === 0}
									outcome={outcome}
									t={t}
									onClick={() =>
										onOutcomeClick?.({
											outcomeId: outcome.id,
											side: index % 2 === 0 ? "yes" : "no",
										})
									}
								/>
							</div>
							<div
								aria-hidden
								className="h-0.5 w-24 overflow-hidden rounded-full"
							>
								<motion.div
									initial={false}
									animate={{ scaleX: probability(outcome.probability) }}
									transition={
										reduce
											? { duration: 0 }
											: { duration: 0.25, ease: EASE_OUT }
									}
									className="h-full origin-left rounded-full bg-emerald-300/70 dark:bg-emerald-400/40"
									style={
										outcome.color
											? { backgroundColor: outcome.color }
											: undefined
									}
								/>
							</div>
						</div>
					))}
				</div>

				<footer className="mt-2 flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
					{chartPoints && (
						<svg
							aria-hidden="true"
							viewBox="0 0 48 22"
							className="h-5 w-12 shrink-0 text-emerald-500 dark:text-emerald-400"
							fill="none"
						>
							<defs>
								<linearGradient id={chartId} x1="0" y1="0" x2="0" y2="1">
									<stop
										offset="0%"
										stopColor="currentColor"
										stopOpacity="0.22"
									/>
									<stop
										offset="100%"
										stopColor="currentColor"
										stopOpacity="0"
									/>
								</linearGradient>
							</defs>
							<polygon
								points={`2,22 ${chartPoints} 46,22`}
								fill={`url(#${chartId})`}
							/>
							<polyline
								points={chartPoints}
								stroke="currentColor"
								strokeWidth="1.75"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
						</svg>
					)}
					<span className="shrink-0">{t("volume", { volume })}</span>
					<motion.button
						type="button"
						aria-label={t("bookmark", { title })}
						aria-pressed={saved}
						onClick={() => {
							if (bookmarked === undefined) setInternalBookmark(!saved);
							onBookmarkChange?.(!saved);
						}}
						whileTap={reduce ? undefined : { scale: 0.85 }}
						transition={SPRING_PRESS}
						className={cn(
							"ml-auto flex size-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
							saved && "text-foreground",
						)}
					>
						<motion.span
							animate={{ scale: saved && !reduce ? [1, 1.2, 1] : 1 }}
							transition={{ duration: 0.22, ease: EASE_OUT }}
						>
							<Bookmark
								aria-hidden
								className={cn("size-4", saved && "fill-current")}
							/>
						</motion.span>
					</motion.button>
				</footer>
			</div>
		</article>
	);
}

function MarketOddsButton({
	positive,
	outcome,
	t,
	onClick,
}: {
	outcome: PredictionMarketCardOutcome;
	positive: boolean;
	t: (
		key: keyof PredictionMarketCardMessages,
		values?: Record<string, string | number>,
	) => string;
	onClick: () => void;
}) {
	const reduce = useReducedMotion();
	const cents = Math.round(probability(outcome.probability) * 100);
	const canHover = useHoverCapable();
	const [hovered, setHovered] = useState(false);
	const [focused, setFocused] = useState(false);
	const showAction = (canHover && hovered) || focused;
	return (
		<motion.button
			type="button"
			aria-label={t("trade", { outcome: outcome.label, percent: cents })}
			onClick={onClick}
			onPointerEnter={(event) => {
				if (event.pointerType !== "touch") setHovered(true);
			}}
			onPointerLeave={() => setHovered(false)}
			onFocus={(event) =>
				setFocused(event.currentTarget.matches(":focus-visible"))
			}
			onBlur={() => setFocused(false)}
			whileTap={reduce ? undefined : { scale: 0.96 }}
			transition={SPRING_PRESS}
			className={cn(
				"relative flex min-h-10 min-w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-background px-3 text-sm font-medium text-foreground shadow-[0_3px_0] transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
				positive &&
					"shadow-emerald-500/20 border-emerald-500/25 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-400",
				!positive &&
					"shadow-rose-500/20 border-rose-500/25 bg-rose-500/10 text-rose-700 hover:bg-rose-500/15 dark:text-rose-400",
			)}
		>
			<ActionSwapText
				value={showAction ? "action" : String(cents)}
				animation="roll"
			>
				{showAction
					? positive
						? t("yes")
						: t("no")
					: t("percent", { percent: cents })}
			</ActionSwapText>
		</motion.button>
	);
}
