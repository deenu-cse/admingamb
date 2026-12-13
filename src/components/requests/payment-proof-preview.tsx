"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { tokenRequestsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";

export function PaymentProofPreview({ requestId }: { requestId: string }) {
  const [open, setOpen] = useState(false);
  const proof = useQuery({
    queryKey: qk.tokenRequestProof(requestId),
    queryFn: () => tokenRequestsApi.paymentProof(requestId),
    enabled: open,
    staleTime: 60_000,
  });

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>View payment screenshot</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Payment screenshot</DialogTitle>
            <DialogDescription>Verify the payment details before approving this token request.</DialogDescription>
          </DialogHeader>
          {proof.isPending ? (
            <ListSkeleton rows={1} className="h-80" />
          ) : proof.error ? (
            <ErrorState error={proof.error} retry={() => void proof.refetch()} />
          ) : proof.data ? (
            <img src={proof.data.imageDataUrl} alt="User's payment screenshot" className="max-h-[70vh] w-full rounded-lg border object-contain" />
          ) : (
            <EmptyState title="No payment screenshot" />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
