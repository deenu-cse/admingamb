"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ReasonDialog } from "@/components/common/reason-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usersApi } from "@/lib/api/endpoints";
import { formatTokens, parseTokens } from "@/lib/format";
import { qk } from "@/lib/query-keys";

/**
 * Mounted once per attempt, so the idempotency key stays the same across retries of this dialog
 * (a timed-out credit can't post twice) and a new adjustment always gets a new key.
 */
export function AdjustDialog({ userId, userName, direction, available, onClose }: { userId: string; userName?: string; direction: "credit" | "debit"; available: number; onClose: () => void }) {
  const qc = useQueryClient();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [input, setInput] = useState("");
  const [reference, setReference] = useState("");
  const amount = parseTokens(input);
  const credit = direction === "credit";
  const tooMuch = !credit && amount !== null && amount > available;
  const ready = amount !== null && amount > 0 && !tooMuch && reference.trim().length >= 2;
  const who = userName ?? "this player";

  return (
    <ReasonDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={credit ? `Add tokens to ${who}` : `Remove tokens from ${who}`}
      description={`${credit ? "Adds play tokens to" : "Removes play tokens from"} the wallet now. ${formatTokens(available)} available. Recorded in the ledger and audit log, and the player is notified.`}
      confirmLabel={credit ? "Add tokens" : "Remove tokens"}
      destructive={!credit}
      success={credit ? "Tokens added" : "Tokens removed"}
      ready={ready}
      onConfirm={(reason) => usersApi.adjust(userId, direction, { amount: amount ?? 0, reason, reference: reference.trim(), idempotencyKey })}
      onDone={() => {
        void qc.invalidateQueries({ queryKey: qk.user(userId) });
        void qc.invalidateQueries({ queryKey: ["users", "list"] });
        void qc.invalidateQueries({ queryKey: qk.overview });
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="adjust-amount">Amount (tokens)</Label>
        <Input id="adjust-amount" inputMode="decimal" autoFocus value={input} onChange={(e) => setInput(e.target.value)} aria-invalid={tooMuch} aria-describedby={tooMuch ? "adjust-error" : undefined} placeholder="100" />
        {amount !== null && amount > 0 && !tooMuch && (
          <p className="text-xs text-muted-foreground">
            New available balance: {formatTokens(credit ? available + amount : available - amount)}
          </p>
        )}
        {tooMuch && <p id="adjust-error" className="text-xs text-destructive">That&apos;s more than the available balance.</p>}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="adjust-reference">Reference</Label>
        <Input id="adjust-reference" autoComplete="off" maxLength={120} value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Payment, source or internal reference" aria-invalid={reference.trim().length > 0 && reference.trim().length < 2} />
      </div>
    </ReasonDialog>
  );
}
