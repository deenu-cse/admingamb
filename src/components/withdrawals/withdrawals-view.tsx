"use client";

import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState, ListSkeleton, LoadMore, PageTitle } from "@/components/common/states";
import { StatusBadge } from "@/components/common/status-badge";
import { FilterChips } from "@/components/common/filter-chips";
import { useAdminEvents } from "@/hooks/use-live-refresh";
import { usePaged } from "@/hooks/use-paged";
import { withdrawalsApi } from "@/lib/api/endpoints";
import type { AdminWithdrawal, WithdrawalStatus } from "@/lib/api/types";
import { formatDateTime, formatTokens, relativeTime } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { WithdrawalActions } from "./withdrawal-actions";

const FILTERS: Array<{ value: WithdrawalStatus | ""; label: string }> = [
  { value: "PENDING", label: "Waiting" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "", label: "All" },
];

const LABEL: Record<WithdrawalStatus, string> = {
  PENDING: "Waiting",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled by player",
};

function WithdrawalRow({ withdrawal }: { withdrawal: AdminWithdrawal }) {
  const pending = withdrawal.status === "PENDING";
  return (
    <li className={cn("flex flex-wrap items-start gap-x-4 gap-y-3 px-3 py-3", pending && "bg-chart-4/5")}>
      <div className="min-w-48 flex-1">
        <Link href={`/users/${withdrawal.userId}`} className="font-medium underline-offset-2 hover:underline">
          {withdrawal.user?.name ?? "Unknown player"}
        </Link>
        {withdrawal.user && <p className="text-xs text-muted-foreground">{withdrawal.user.email}</p>}
        <p className="mt-1 break-all text-sm"><span className="font-medium">{withdrawal.payoutMethod}:</span> {withdrawal.payoutDetails}</p>
        {withdrawal.note && <p className="mt-1 text-sm">“{withdrawal.note}”</p>}
        <p className="mt-1 text-xs text-muted-foreground" title={formatDateTime(withdrawal.createdAt)}>
          Requested {relativeTime(withdrawal.createdAt)}
          {pending && withdrawal.available !== null ? ` · ${formatTokens(withdrawal.available)} available after reserve` : ""}
        </p>
        {!pending && (
          <p className="mt-1 text-xs text-muted-foreground">
            {withdrawal.status === "CANCELLED" ? "Cancelled by player" : `${withdrawal.status === "APPROVED" ? "Approved" : "Rejected"} by ${withdrawal.decidedBy?.name ?? "staff"}`}
            {withdrawal.decidedAt ? ` ${relativeTime(withdrawal.decidedAt)}` : ""}
            {withdrawal.reason ? ` · ${withdrawal.reason}` : ""}
            {withdrawal.payoutReference ? ` · Reference: ${withdrawal.payoutReference}` : ""}
          </p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="tabular text-lg font-bold leading-none">{formatTokens(withdrawal.amount)}</p>
          <p className="text-[11px] text-muted-foreground">tokens</p>
        </div>
        {pending ? <WithdrawalActions withdrawal={withdrawal} /> : <StatusBadge status={withdrawal.status} label={LABEL[withdrawal.status]} />}
      </div>
    </li>
  );
}

export function WithdrawalsView() {
  const [status, setStatus] = useState<WithdrawalStatus | "">("PENDING");
  const query = { status };
  const list = usePaged(qk.withdrawals(query), (cursor) => withdrawalsApi.list({ ...query, cursor, limit: 25 }));
  useAdminEvents(["admin:withdrawal"], [qk.withdrawalsAll], { ms: 1000 });

  return (
    <>
      <PageTitle hint="Review payout destinations and decide only after checking the request. Rejection returns reserved tokens.">Withdrawals</PageTitle>
      <div className="mb-3">
        <FilterChips label="Show withdrawals" value={status} options={FILTERS} onChange={setStatus} />
      </div>
      {list.isPending ? (
        <ListSkeleton rows={4} className="h-20" />
      ) : list.error ? (
        <ErrorState error={list.error} retry={() => void list.refetch()} />
      ) : list.items.length === 0 ? (
        <EmptyState title={status === "PENDING" ? "Nothing waiting" : "No withdrawals"} hint={status === "PENDING" ? "New withdrawal requests appear here as players submit them." : undefined} />
      ) : (
        <>
          <ul aria-label="Withdrawal requests" className="divide-y overflow-hidden rounded-lg border bg-card">
            {list.items.map((withdrawal) => <WithdrawalRow key={withdrawal.id} withdrawal={withdrawal} />)}
          </ul>
          <LoadMore hasNext={list.hasNextPage} loading={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()} />
        </>
      )}
    </>
  );
}
