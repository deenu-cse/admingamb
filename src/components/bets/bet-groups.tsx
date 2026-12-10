"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { ReasonDialog } from "@/components/common/reason-dialog";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { betsApi } from "@/lib/api/endpoints";
import type { AdminBet } from "@/lib/api/types";
import { formatDate, formatDateTime, formatOdds, formatTokens, humanize } from "@/lib/format";
import { cn } from "@/lib/utils";

const OPEN = new Set(["PENDING_DELAY", "ACCEPTED"]);
const SETTLED = new Set(["WON", "LOST", "CASHED_OUT", "VOID"]);

/** What a settled bet made for the player: payout minus what it put at risk (a lay risks its liability). */
export const betPnl = (b: AdminBet): number => b.payout - b.liability;

interface Group {
  key: string;
  title: string;
  matchId: string | null;
  bets: AdminBet[];
}

/** Singles grouped by match in the order they arrive; accumulators share one group. */
export function groupByMatch(bets: AdminBet[]): Group[] {
  const groups = new Map<string, Group>();
  for (const b of bets) {
    const leg = b.legs[0];
    const acca = b.kind === "ACCA" || !leg;
    const key = acca ? "acca" : leg.matchId;
    const g = groups.get(key) ?? { key, title: acca ? "Combo bets" : leg.matchTitle, matchId: acca ? null : leg.matchId, bets: [] };
    g.bets.push(b);
    groups.set(key, g);
  }
  return [...groups.values()];
}

function Result({ bet: b }: { bet: AdminBet }) {
  if (OPEN.has(b.status)) {
    return (
      <p className="text-right text-sm">
        <span className="block text-[11px] text-muted-foreground">{b.status === "PENDING_DELAY" ? "Confirming" : "Open"} · returns</span>
        <span className="tabular font-semibold">{formatTokens(b.potentialReturn)}</span>
      </p>
    );
  }
  if (b.status === "REJECTED") return <StatusBadge status="REJECTED" label="Rejected" />;
  if (b.status === "VOID") return <StatusBadge status="VOID" label="Void · refunded" />;
  const pnl = betPnl(b);
  return (
    <p className="text-right text-sm">
      <span className="block text-[11px] text-muted-foreground">{b.status === "CASHED_OUT" ? "Cashed out" : b.status === "WON" ? "Won" : "Lost"}</span>
      <span className={cn("tabular font-semibold", pnl > 0 && "text-up", pnl < 0 && "text-down")}>{formatTokens(pnl, { sign: true })}</span>
    </p>
  );
}

function BetRow({ bet: b, onVoid }: { bet: AdminBet; onVoid: (b: AdminBet) => void }) {
  const leg = b.legs[0];
  const lay = b.side === "LAY";
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_9rem_8rem_auto]">
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 font-medium">
          <span className={cn("rounded px-1 text-[10px] font-bold", lay ? "bg-pink-200 text-pink-950" : "bg-sky-200 text-sky-950")}>{lay ? "LAY" : "BACK"}</span>
          <span className="truncate">
            {b.kind === "ACCA" ? `${b.legs.length}-leg combo` : `${leg?.selectionName ?? ""}${leg?.line ? ` ${leg.line}` : ""}`}
          </span>
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {b.kind === "ACCA" ? b.legs.map((l) => l.selectionName).join(" + ") : leg?.marketName}
          {leg?.inPlay ? " · in-play" : ""} · {formatDateTime(b.placedAt)}
        </p>
        {b.rejectReason && <p className="text-xs text-muted-foreground">Why: {humanize(b.rejectReason)}</p>}
        {b.voidReason && <p className="text-xs text-muted-foreground">Void: {b.voidReason}</p>}
      </div>
      <p className="tabular hidden text-sm sm:block">
        {formatTokens(b.stake)} <span className="text-muted-foreground">@ {formatOdds(b.odds)}</span>
        {lay && <span className="block text-[11px] text-muted-foreground">risk {formatTokens(b.liability)}</span>}
      </p>
      <div className="flex justify-end">
        <Result bet={b} />
      </div>
      <div className="col-span-2 flex justify-end sm:col-span-1">
        {OPEN.has(b.status) ? (
          <Button variant="outline" size="xs" onClick={() => onVoid(b)}>
            Void
          </Button>
        ) : (
          <span className="hidden w-10 sm:block" />
        )}
      </div>
    </li>
  );
}

function GroupHeader({ group: g }: { group: Group }) {
  const staked = g.bets.reduce((n, b) => n + (b.status === "REJECTED" ? 0 : b.stake), 0);
  const settled = g.bets.filter((b) => SETTLED.has(b.status));
  const pnl = settled.reduce((n, b) => n + betPnl(b), 0);
  const atRisk = g.bets.filter((b) => OPEN.has(b.status)).reduce((n, b) => n + b.liability, 0);
  return (
    <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b bg-muted/40 px-3 py-2">
      <h3 className="min-w-0 truncate font-semibold">
        {g.matchId ? (
          <Link href={`/matches/${g.matchId}`} className="underline-offset-2 hover:underline">
            {g.title}
          </Link>
        ) : (
          g.title
        )}
      </h3>
      <p className="tabular text-xs text-muted-foreground">
        {/* Replays reuse a match's name, so the date tells two runs of it apart. */}
        {formatDate(g.bets[0]!.placedAt)} · {g.bets.length} {g.bets.length === 1 ? "bet" : "bets"} · staked {formatTokens(staked)}
        {atRisk > 0 && ` · ${formatTokens(atRisk)} open`}
        {settled.length > 0 && (
          <>
            {" · result "}
            <span className={cn("font-semibold", pnl > 0 && "text-up", pnl < 0 && "text-down")}>{formatTokens(pnl, { sign: true })}</span>
          </>
        )}
      </p>
    </header>
  );
}

/** A player's bets as one card per match, each bet on its own line with what it won or lost. */
export function BetGroups({ bets }: { bets: AdminBet[] }) {
  const qc = useQueryClient();
  const [voiding, setVoiding] = useState<AdminBet | null>(null);
  return (
    <>
      <div className="grid gap-3">
        {groupByMatch(bets).map((g) => (
          <section key={g.key} aria-label={g.title} className="overflow-hidden rounded-lg border bg-card">
            <GroupHeader group={g} />
            <ul className="divide-y">
              {g.bets.map((b) => (
                <BetRow key={b.id} bet={b} onVoid={setVoiding} />
              ))}
            </ul>
          </section>
        ))}
      </div>
      {voiding && (
        <ReasonDialog
          open
          onOpenChange={(open) => !open && setVoiding(null)}
          title="Void this bet?"
          description={`Returns the ${formatTokens(voiding.liability)} tokens held for this bet to ${voiding.user?.name ?? "the player"} and removes it from the book. Settled bets are corrected by resettling the market instead.`}
          confirmLabel="Void bet"
          destructive
          success="Bet voided"
          onConfirm={(reason) => betsApi.voidBet(voiding.id, reason)}
          onDone={() => {
            void qc.invalidateQueries({ queryKey: ["bets"] });
            void qc.invalidateQueries({ queryKey: ["users"] });
            void qc.invalidateQueries({ queryKey: ["risk"] });
          }}
        />
      )}
    </>
  );
}
