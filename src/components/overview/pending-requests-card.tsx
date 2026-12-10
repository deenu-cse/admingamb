"use client";

import { ArrowRight, Coins } from "lucide-react";
import Link from "next/link";
import { ErrorState, ListSkeleton } from "@/components/common/states";
import { RequestList } from "@/components/requests/request-list";
import { Card } from "@/components/ui/card";
import { usePendingRequests } from "@/hooks/use-pending-requests";

const SHOWN = 4;

/** The oldest waiting token requests, answerable right here. */
export function PendingRequestsCard() {
  const { data, isPending, error, refetch } = usePendingRequests();
  const waiting = data?.items ?? [];
  return (
    <Card className="gap-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            Token requests
            {waiting.length > 0 && <span className="tabular rounded-full bg-chart-4 px-2 text-xs font-bold text-background">{waiting.length >= 50 ? "50+" : waiting.length} waiting</span>}
          </h2>
          <p className="text-sm text-muted-foreground">Oldest first. Approving adds the tokens at once.</p>
        </div>
        <Link href="/requests" className="inline-flex shrink-0 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          All requests <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      {isPending ? (
        <ListSkeleton rows={2} className="h-14" />
      ) : error ? (
        <ErrorState error={error} retry={() => void refetch()} />
      ) : waiting.length === 0 ? (
        <p className="flex items-center gap-2 rounded-lg border border-dashed px-3 py-4 text-sm text-muted-foreground">
          <Coins className="size-4" aria-hidden /> Nothing waiting. New requests appear here live.
        </p>
      ) : (
        <>
          <RequestList label="Waiting token requests" requests={waiting.slice(0, SHOWN)} compact />
          {waiting.length > SHOWN && (
            <Link href="/requests" className="text-sm font-medium underline-offset-2 hover:underline">
              {waiting.length - SHOWN} more waiting
            </Link>
          )}
        </>
      )}
    </Card>
  );
}
