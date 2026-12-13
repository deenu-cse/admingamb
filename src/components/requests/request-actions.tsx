"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, X } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { ReasonDialog } from "@/components/common/reason-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api/client";
import { tokenRequestsApi } from "@/lib/api/endpoints";
import type { TokenRequest } from "@/lib/api/types";
import { formatTokens } from "@/lib/format";
import { qk } from "@/lib/query-keys";

function useRefreshAfterDecision() {
  const qc = useQueryClient();
  return (r: TokenRequest) => {
    void qc.invalidateQueries({ queryKey: qk.tokenRequestsAll });
    void qc.invalidateQueries({ queryKey: qk.overview });
    void qc.invalidateQueries({ queryKey: qk.user(r.userId) });
  };
}

/** Approve adds the tokens at once; the note is optional and shown to the player. */
function ApproveDialog({ request, onClose }: { request: TokenRequest; onClose: () => void }) {
  const id = useId();
  const [note, setNote] = useState("");
  const refresh = useRefreshAfterDecision();
  const m = useMutation({
    mutationFn: () => tokenRequestsApi.approve(request.id, note.trim() || undefined),
    onSuccess: () => {
      toast.success(`${formatTokens(request.amount)} tokens added for ${request.user?.name ?? "the player"}`);
      refresh(request);
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  return (
    <Dialog open onOpenChange={(open) => !open && !m.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add {formatTokens(request.amount)} tokens?</DialogTitle>
          <DialogDescription>
            Verify the payment screenshot, then credit {request.user?.name ?? "this player"} now
            {request.available !== null ? `, from ${formatTokens(request.available)} to ${formatTokens(request.available + request.amount)} available` : ""}. Recorded in the ledger and the audit log.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!m.isPending) m.mutate();
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor={id}>Note to the player (optional)</Label>
            <Textarea id={id} rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Good luck in the next match" />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" disabled={m.isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={m.isPending}>
              {m.isPending && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
              Approve and add tokens
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Approve and Reject for one pending request. */
export function RequestActions({ request, size = "sm" }: { request: TokenRequest; size?: "sm" | "xs" }) {
  const [open, setOpen] = useState<"approve" | "reject" | null>(null);
  const refresh = useRefreshAfterDecision();
  const who = request.user?.name ?? "the player";
  return (
    <div className="flex items-center gap-1.5">
      <Button size={size} disabled={!request.hasPaymentProof} onClick={() => setOpen("approve")} aria-label={`Approve ${formatTokens(request.amount)} tokens for ${who}`}>
        <Check className="size-3.5" aria-hidden /> Approve
      </Button>
      <Button size={size} variant="outline" onClick={() => setOpen("reject")} aria-label={`Reject the request from ${who}`}>
        <X className="size-3.5" aria-hidden /> Reject
      </Button>
      {open === "approve" && <ApproveDialog request={request} onClose={() => setOpen(null)} />}
      {open === "reject" && (
        <ReasonDialog
          open
          onOpenChange={(o) => !o && setOpen(null)}
          title={`Reject ${who}'s request?`}
          description={`No tokens are added. ${who} sees your reason in their notifications and wallet.`}
          confirmLabel="Reject request"
          destructive
          success="Request rejected"
          onConfirm={(reason) => tokenRequestsApi.reject(request.id, reason)}
          onDone={() => refresh(request)}
        />
      )}
    </div>
  );
}
