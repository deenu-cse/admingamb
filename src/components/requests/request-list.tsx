"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/common/status-badge";
import type { TokenRequest } from "@/lib/api/types";
import { formatDateTime, formatTokens, relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { RequestActions } from "./request-actions";
import { PaymentProofPreview } from "./payment-proof-preview";

const STATUS_LABEL: Record<TokenRequest["status"], string> = { PENDING: "Waiting", APPROVED: "Approved", REJECTED: "Rejected", CANCELLED: "Cancelled by player" };

/** One request as a row: who, how much, why, and what happened to it. */
export function RequestRow({ request: r, hideUser, compact }: { request: TokenRequest; hideUser?: boolean; compact?: boolean }) {
  const pending = r.status === "PENDING";
  return (
    <li className={cn("flex flex-wrap items-start gap-x-4 gap-y-2 px-3 py-3", pending && "bg-chart-4/5")}>
      <div className="min-w-40 flex-1">
        {!hideUser && (
          <Link href={`/users/${r.userId}`} className="font-medium underline-offset-2 hover:underline">
            {r.user?.name ?? "Unknown player"}
          </Link>
        )}
        {!hideUser && !compact && r.user && <p className="text-xs text-muted-foreground">{r.user.email}</p>}
        {r.note && <p className={cn("text-sm", !hideUser && "mt-1")}>&ldquo;{r.note}&rdquo;</p>}
        {r.hasPaymentProof ? <div className="mt-2"><PaymentProofPreview requestId={r.id} /></div> : <p className="mt-2 text-xs font-semibold text-destructive">Payment screenshot missing</p>}
        <p className="mt-0.5 text-xs text-muted-foreground" title={formatDateTime(r.createdAt)}>
          {r.paymentMethod} Â· UTR {r.utr ?? "not provided"}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground" title={formatDateTime(r.createdAt)}>
          Asked {relativeTime(r.createdAt)}
          {r.available !== null && pending ? ` · has ${formatTokens(r.available)} available` : ""}
        </p>
        {!pending && r.status !== "CANCELLED" && (
          <p className="mt-0.5 text-xs text-muted-foreground">
            {r.status === "APPROVED" ? "Approved" : "Rejected"} by {r.decidedBy?.name ?? "staff"}
            {r.decidedAt ? ` ${relativeTime(r.decidedAt)}` : ""}
            {r.reason ? `: ${r.reason}` : ""}
          </p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="tabular text-lg font-bold leading-none">{formatTokens(r.amount)}</p>
          <p className="text-[11px] text-muted-foreground">tokens</p>
        </div>
        {pending ? <RequestActions request={r} /> : <StatusBadge status={r.status} label={STATUS_LABEL[r.status]} />}
      </div>
    </li>
  );
}

export function RequestList({ requests, hideUser, compact, label }: { requests: TokenRequest[]; hideUser?: boolean; compact?: boolean; label: string }) {
  return (
    <ul aria-label={label} className="divide-y overflow-hidden rounded-lg border bg-card">
      {requests.map((r) => (
        <RequestRow key={r.id} request={r} hideUser={hideUser} compact={compact} />
      ))}
    </ul>
  );
}
