"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { useId, useState } from "react";
import { ReasonDialog } from "@/components/common/reason-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { withdrawalsApi } from "@/lib/api/endpoints";
import type { AdminWithdrawal } from "@/lib/api/types";
import { formatTokens } from "@/lib/format";
import { qk } from "@/lib/query-keys";

export function WithdrawalActions({ withdrawal }: { withdrawal: AdminWithdrawal }) {
  const queryClient = useQueryClient();
  const referenceId = useId();
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  const [payoutReference, setPayoutReference] = useState("");
  const player = withdrawal.user?.name ?? "this player";
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: qk.withdrawalsAll });
    void queryClient.invalidateQueries({ queryKey: qk.overview });
    void queryClient.invalidateQueries({ queryKey: qk.user(withdrawal.userId) });
  };

  return (
    <div className="flex items-center gap-1.5">
      <Button size="sm" onClick={() => setAction("approve")} aria-label={`Approve ${formatTokens(withdrawal.amount)} withdrawal for ${player}`}>
        <Check className="size-3.5" aria-hidden /> Approve
      </Button>
      <Button size="sm" variant="outline" onClick={() => setAction("reject")} aria-label={`Reject withdrawal from ${player}`}>
        <X className="size-3.5" aria-hidden /> Reject
      </Button>
      {action === "approve" && (
        <ReasonDialog
          open
          onOpenChange={(open) => !open && setAction(null)}
          title={`Approve ${formatTokens(withdrawal.amount)} tokens for ${player}?`}
          description="Confirm only after sending the payout. Approval closes the request and records the payout reference and reason."
          confirmLabel="Confirm payout sent"
          success="Withdrawal approved"
          ready={payoutReference.trim().length <= 120}
          onConfirm={(reason) => withdrawalsApi.approve(withdrawal.id, { reason, ...(payoutReference.trim() ? { payoutReference: payoutReference.trim() } : {}) })}
          onDone={refresh}
        >
          <div className="grid gap-1.5">
            <Label htmlFor={referenceId}>Payout reference (optional)</Label>
            <Input id={referenceId} maxLength={120} value={payoutReference} onChange={(event) => setPayoutReference(event.target.value)} placeholder="Bank or UPI transaction ID" />
          </div>
        </ReasonDialog>
      )}
      {action === "reject" && (
        <ReasonDialog
          open
          onOpenChange={(open) => !open && setAction(null)}
          title={`Reject ${player}'s withdrawal?`}
          description="The reserved tokens return to the player's wallet. The player sees your reason."
          confirmLabel="Reject and return tokens"
          destructive
          success="Withdrawal rejected and tokens returned"
          onConfirm={(reason) => withdrawalsApi.reject(withdrawal.id, reason)}
          onDone={refresh}
        />
      )}
    </div>
  );
}
