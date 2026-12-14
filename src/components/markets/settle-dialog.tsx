"use client";

import { useId, useState } from "react";
import { ReasonDialog } from "@/components/common/reason-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { marketsApi } from "@/lib/api/endpoints";
import type { AdminMarket } from "@/lib/api/types";
import { formatTokens } from "@/lib/format";

/** Session (fancy) markets: their lines move every ball, so they settle from the final number, not a winner. */
export const FANCY_TYPES: ReadonlySet<string> = new Set(["SESSION_RUNS", "INNINGS_TOTAL", "NEXT_OVER_RUNS", "PLAYER_RUNS", "FALL_OF_NEXT_WICKET"]);

/** "168" → 168; anything that isn't a whole number of runs → null. */
function parseRuns(text: string): number | null {
  const t = text.trim();
  return /^\d{1,5}$/.test(t) ? Number(t) : null;
}

/** Settle picks the winners; resettle reverses every payout first, so a player's balance can go down. */
export function SettleDialog({ market, mode, onClose, onDone }: { market: AdminMarket; mode: "settle" | "resettle"; onClose: () => void; onDone: () => void }) {
  const runsId = useId();
  const [winners, setWinners] = useState<string[]>([]);
  const [finalRuns, setFinalRuns] = useState("");
  const [voidAll, setVoidAll] = useState(false);
  const resettle = mode === "resettle";
  const staked = market.book?.totalStake ?? 0;
  const fancy = FANCY_TYPES.has(market.type);
  const runs = parseRuns(finalRuns);

  return (
    <ReasonDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={resettle ? "Resettle this market?" : "Settle this market?"}
      description={
        resettle
          ? "Reverses the previous result and pays again on the new one. Players may lose tokens they've already received."
          : `Pays out every bet on ${market.name}${staked ? ` (${formatTokens(staked)} tokens staked)` : ""}. To correct it afterwards you'd have to resettle.`
      }
      confirmLabel={resettle ? "Resettle market" : "Settle market"}
      destructive
      success={resettle ? "Market resettled" : "Market settled"}
      ready={voidAll || (fancy ? runs !== null : winners.length > 0)}
      onConfirm={(reason) => {
        const body = voidAll ? { void: true, reason } : fancy ? { settledValue: runs ?? 0, reason } : { winningSelectionIds: winners, reason };
        return resettle ? marketsApi.resettle(market.id, body) : marketsApi.settle(market.id, body);
      }}
      onDone={onDone}
    >
      {fancy ? (
        <div className="grid gap-1.5">
          <Label htmlFor={runsId}>Final runs</Label>
          <Input id={runsId} inputMode="numeric" autoComplete="off" placeholder="e.g. 168" value={finalRuns} disabled={voidAll} onChange={(e) => setFinalRuns(e.target.value)} />
          <p className="text-xs text-muted-foreground">
            The run line moved during play, so bets sit at different runs. Each bet settles against its own run: Yes wins above it, No below it.
          </p>
        </div>
      ) : (
        <fieldset className="grid gap-1.5" disabled={voidAll}>
          <legend className="mb-1 text-sm font-medium">Winning selection</legend>
          <p className="text-xs text-muted-foreground">Pick more than one for a dead heat: each pays a share of its stake.</p>
          {market.selections.map((s) => (
            <label key={s.id} className="flex items-center gap-2 rounded-md border px-2.5 py-2 text-sm has-checked:border-primary">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={winners.includes(s.id)}
                onChange={(e) => setWinners((w) => (e.target.checked ? [...w, s.id] : w.filter((x) => x !== s.id)))}
              />
              {s.name}
            </label>
          ))}
        </fieldset>
      )}
      {resettle && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-primary" checked={voidAll} onChange={(e) => setVoidAll(e.target.checked)} />
          Void the market instead, refunding every stake
        </label>
      )}
    </ReasonDialog>
  );
}
