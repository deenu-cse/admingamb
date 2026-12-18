"use client";

import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ErrorState, ListSkeleton, PageTitle } from "@/components/common/states";
import { StatTile } from "@/components/common/stat-tile";
import { useAdminEvents } from "@/hooks/use-live-refresh";
import { overviewApi } from "@/lib/api/endpoints";
import { formatTokens } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { AddTokensCard } from "./add-tokens-card";
import { OverviewCharts } from "./overview-charts";
import { PendingRequestsCard } from "./pending-requests-card";

const toneOf = (units: number) => (units > 0 ? "up" : units < 0 ? "down" : undefined);
const count = (n: number) => n.toLocaleString("en-US");

function Group({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section aria-label={title} className="grid gap-2">
      <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h2>
      <div className={className ?? "grid grid-cols-2 gap-2 md:grid-cols-3"}>{children}</div>
    </section>
  );
}

export function OverviewView() {
  const { data, isPending, error, refetch } = useQuery({ queryKey: qk.overview, queryFn: overviewApi.get, refetchInterval: 15_000 });
  useAdminEvents(["admin:bet", "admin:liability", "admin:token-request"], [qk.overview], { ms: 2000 });

  return (
    <>
      <PageTitle hint="Tokens are play money with no cash value. P&L is the house token account, from the ledger.">Overview</PageTitle>

      <div className="mb-5 grid gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <PendingRequestsCard />
        <AddTokensCard />
      </div>

      {isPending ? (
        <ListSkeleton rows={3} className="h-20" />
      ) : error ? (
        <ErrorState error={error} retry={() => void refetch()} />
      ) : (
        <div className="grid gap-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <Group title="Players">
              <StatTile label="Total players" value={count(data.users.total)} hint={`${data.users.suspended} suspended`} />
              <StatTile label="Online now" value={count(data.users.activeNow)} hint="Connected right now" />
              <StatTile label="Joined today" value={count(data.users.newToday)} hint="UTC day" />
            </Group>
            <Group title="Tokens">
              <StatTile label="In wallets" value={formatTokens(data.tokens.circulation)} hint="All players together" />
              <StatTile label="Locked in bets" value={formatTokens(data.tokens.locked)} hint={`${count(data.openBets)} open bets`} />
              <StatTile label="Deposits waiting" value={count(data.pendingTokenRequests)} hint="Payment review" />
            </Group>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Group title="Betting today (UTC)">
              <StatTile label="Bets placed" value={count(data.today.bets)} />
              <StatTile label="Tokens staked" value={formatTokens(data.today.staked)} />
              <StatTile label="House could lose" value={formatTokens(data.totalLiability)} hint="Worst case on open bets" />
            </Group>
            <Group title="House profit and loss">
              <StatTile label="Today" value={formatTokens(data.housePnl.today, { sign: true })} tone={toneOf(data.housePnl.today)} />
              <StatTile label="Last 7 days" value={formatTokens(data.housePnl.d7, { sign: true })} tone={toneOf(data.housePnl.d7)} />
              <StatTile label="Last 30 days" value={formatTokens(data.housePnl.d30, { sign: true })} tone={toneOf(data.housePnl.d30)} />
            </Group>
          </div>
          <section aria-label="Bet and withdrawal activity" className="grid gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Bet and withdrawal totals (UTC)</h2>
            <div className="overflow-x-auto rounded-lg border bg-card">
              <table className="w-full min-w-[620px] text-sm">
                <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
                  <tr><th className="px-3 py-2">Period</th><th className="px-3 py-2">Bets</th><th className="px-3 py-2">Bet amount</th><th className="px-3 py-2">Withdrawals</th><th className="px-3 py-2">Withdrawal amount</th></tr>
                </thead>
                <tbody className="divide-y">
                  {([["today", "Today"], ["yesterday", "Yesterday"], ["d7", "Last 7 days"], ["d30", "Last 30 days"]] as const).map(([key, label]) => (
                    <tr key={key}>
                      <th scope="row" className="px-3 py-2 text-left font-medium">{label}</th>
                      <td className="px-3 py-2 tabular-nums">{count(data.activity[key].bets.count)}</td>
                      <td className="px-3 py-2 tabular-nums">{formatTokens(data.activity[key].bets.amount)}</td>
                      <td className="px-3 py-2 tabular-nums">{count(data.activity[key].withdrawals.count)}</td>
                      <td className="px-3 py-2 tabular-nums">{formatTokens(data.activity[key].withdrawals.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
      <div className="mt-5">
        <OverviewCharts />
      </div>
    </>
  );
}
