"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ReasonDialog } from "@/components/common/reason-dialog";
import { ErrorState, ListSkeleton, PageTitle } from "@/components/common/states";
import { StatusBadge } from "@/components/common/status-badge";
import { MarketsSection } from "@/components/markets/markets-section";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useMatchEvents } from "@/hooks/use-live-refresh";
import { errorMessage } from "@/lib/api/client";
import { matchesApi } from "@/lib/api/endpoints";
import type { MatchDetail } from "@/lib/api/types";
import { formatDateTime, relativeTime } from "@/lib/format";
import { qk } from "@/lib/query-keys";

function LiveState({ match }: { match: MatchDetail }) {
  const s = match.currentState;
  const [a, b] = match.teams;
  const pa = s?.winProbabilityBps === null || s?.winProbabilityBps === undefined ? null : Math.round(s.winProbabilityBps / 100);
  return (
    <Card className="gap-2 p-3">
      <div className="grid gap-1">
        {match.teams.map((team) => {
          const innings = match.score.filter((i) => i.teamKey === team.key);
          return (
            <div key={team.key} className="flex items-baseline justify-between gap-2">
              <span className="truncate">{team.name}</span>
              <span className="tabular font-semibold">{innings.length ? innings.map((i) => `${i.runs}/${i.wickets} (${i.overs})`).join(" & ") : "—"}</span>
            </div>
          );
        })}
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">{match.statusText || "Waiting for the match to start"}</p>
      {s && (
        <dl className="tabular grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
          <div><dt className="text-xs text-muted-foreground">Run rate</dt><dd>{(s.runRate100 / 100).toFixed(2)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Target</dt><dd>{s.target ?? "—"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Required rate</dt><dd>{s.requiredRunRate100 === null ? "—" : (s.requiredRunRate100 / 100).toFixed(2)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Win probability</dt><dd>{pa === null || !a || !b ? "—" : `${a.shortName} ${pa}% · ${b.shortName} ${100 - pa}%`}</dd></div>
          <div className="col-span-2"><dt className="text-xs text-muted-foreground">Batting</dt><dd>{[s.striker, s.nonStriker].flatMap((p) => (p ? [`${p.name} ${p.runs} (${p.balls})`] : [])).join(", ") || "—"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Bowling</dt><dd>{s.bowler ? `${s.bowler.name} ${s.bowler.wickets}/${s.bowler.runs}` : "—"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Last balls</dt><dd>{s.lastSixBalls.join(" ") || "—"}</dd></div>
        </dl>
      )}
    </Card>
  );
}

function MatchDataTabs({ match }: { match: MatchDetail }) {
  const [tab, setTab] = useState<"scorecard" | "balls">("scorecard");
  const teamName = (key: string) => match.teams.find((team) => team.key === key)?.name ?? key;
  const overs = (balls: number) => `${Math.floor(balls / 6)}.${balls % 6}`;
  return (
    <Card className="gap-3 p-3">
      <div role="tablist" aria-label="Match data" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
        {([["scorecard", "Scorecard"], ["balls", "Live ball by ball"]] as const).map(([value, label]) => (
          <Button key={value} type="button" role="tab" aria-selected={tab === value} variant={tab === value ? "default" : "ghost"} onClick={() => setTab(value)}>{label}</Button>
        ))}
      </div>
      {tab === "scorecard" ? (
        match.scorecard.length === 0 ? <p className="py-4 text-center text-sm text-muted-foreground">The scorecard is not available yet.</p> : (
          <div className="space-y-3">
            {match.scorecard.map((innings) => (
              <section key={innings.number} className="overflow-x-auto rounded-lg border">
                <div className="flex items-center justify-between gap-2 bg-muted/60 px-3 py-2 text-sm font-bold">
                  <span>{teamName(innings.battingTeamKey)} · Innings {innings.number}</span>
                  <span className="tabular">{innings.runs}/{innings.wickets} ({overs(innings.balls)})</span>
                </div>
                <table className="w-full min-w-[420px] text-xs">
                  <thead className="text-left text-muted-foreground"><tr><th className="px-2 py-1.5">Batter</th><th className="px-2 py-1.5">Dismissal</th><th className="px-2 py-1.5 text-right">R</th><th className="px-2 py-1.5 text-right">B</th><th className="px-2 py-1.5 text-right">4s</th><th className="px-2 py-1.5 text-right">6s</th></tr></thead>
                  <tbody className="divide-y">
                    {innings.batting.map((batter) => <tr key={batter.playerId}><th className="px-2 py-1.5 text-left font-semibold">{batter.name}</th><td className="max-w-40 truncate px-2 py-1.5 text-muted-foreground">{batter.dismissal ?? "not out"}</td><td className="px-2 py-1.5 text-right tabular">{batter.runs}</td><td className="px-2 py-1.5 text-right tabular">{batter.balls}</td><td className="px-2 py-1.5 text-right tabular">{batter.fours}</td><td className="px-2 py-1.5 text-right tabular">{batter.sixes}</td></tr>)}
                  </tbody>
                </table>
                <table className="w-full min-w-[360px] border-t text-xs">
                  <thead className="text-left text-muted-foreground"><tr><th className="px-2 py-1.5">Bowler</th><th className="px-2 py-1.5 text-right">O</th><th className="px-2 py-1.5 text-right">M</th><th className="px-2 py-1.5 text-right">R</th><th className="px-2 py-1.5 text-right">W</th></tr></thead>
                  <tbody className="divide-y">
                    {innings.bowling.map((bowler) => <tr key={bowler.playerId}><th className="px-2 py-1.5 text-left font-semibold">{bowler.name}</th><td className="px-2 py-1.5 text-right tabular">{overs(bowler.balls)}</td><td className="px-2 py-1.5 text-right tabular">{bowler.maidens}</td><td className="px-2 py-1.5 text-right tabular">{bowler.runs}</td><td className="px-2 py-1.5 text-right tabular">{bowler.wickets}</td></tr>)}
                  </tbody>
                </table>
                {innings.extras && <p className="px-3 py-2 text-xs text-muted-foreground">Extras {innings.extras.total} (w {innings.extras.wides}, nb {innings.extras.noBalls}, b {innings.extras.byes}, lb {innings.extras.legByes}, pen {innings.extras.penalty})</p>}
              </section>
            ))}
          </div>
        )
      ) : match.commentary.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">Ball-by-ball data is not available for this match yet.</p>
      ) : (
        <ol aria-label="Latest deliveries" className="divide-y">
          {[...match.commentary].reverse().map((ball) => (
            <li key={ball.id} className="flex items-start gap-3 py-2 text-sm">
              <span className="w-10 shrink-0 tabular font-bold text-muted-foreground">{ball.label}</span>
              <p className="min-w-0 flex-1">{ball.commentary || `${ball.bowler.name} to ${ball.batter.name}`}{ball.wicket ? ` · WICKET: ${ball.wicket.playerOutName}` : ""}</p>
              <span className="shrink-0 tabular font-semibold">{ball.scoreAfter.runs}/{ball.scoreAfter.wickets}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

function MatchControls({ match }: { match: MatchDetail }) {
  const qc = useQueryClient();
  const [change, setChange] = useState<"betting" | "featured" | "visible" | null>(null);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["matches", "detail", match.id] });
  const resync = useMutation({
    mutationFn: () => matchesApi.resync(match.id),
    onSuccess: (r) => {
      toast.success(r.changed ? "Resynced: match data updated" : "Resynced: already up to date");
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  const reevaluate = useMutation({
    mutationFn: () => matchesApi.reevaluate(match.id),
    onSuccess: () => {
      toast.success("Markets re-evaluated");
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <>
      <div className="flex items-center gap-2 text-sm">
        <Switch id="betting" checked={match.bettingEnabled} onCheckedChange={() => setChange("betting")} />
        <Label htmlFor="betting">Betting</Label>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <Switch id="featured" checked={match.featured} onCheckedChange={() => setChange("featured")} />
        <Label htmlFor="featured">Featured</Label>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <Switch id="visible" checked={match.visible} onCheckedChange={() => setChange("visible")} />
        <Label htmlFor="visible">Visible to players</Label>
      </div>
      <Button variant="outline" size="sm" disabled={resync.isPending} onClick={() => resync.mutate()}>
        {resync.isPending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <RefreshCw className="size-3.5" aria-hidden />}
        Force resync
      </Button>
      <Button variant="outline" size="sm" disabled={reevaluate.isPending} onClick={() => reevaluate.mutate()}>
        Re-evaluate markets
      </Button>
      {change && (
        <ReasonDialog
          open
          onOpenChange={(open) => !open && setChange(null)}
          title={change === "betting" ? (match.bettingEnabled ? "Turn betting off?" : "Turn betting on?") : change === "featured" ? (match.featured ? "Remove from featured?" : "Feature this match?") : (match.visible ? "Hide this match from players?" : "Show this match to players?")}
          description={change === "betting" ? (match.bettingEnabled ? "Suspends every market on this match. Open bets are not affected." : "Lets this match's markets open again.") : change === "featured" ? "Changes where this match appears on the player home page." : "Hidden matches are removed from player match lists."}
          confirmLabel="Confirm"
          destructive={(change === "betting" && match.bettingEnabled) || (change === "visible" && match.visible)}
          success="Match updated"
          onConfirm={(reason) => matchesApi.patch(match.id, change === "betting" ? { bettingEnabled: !match.bettingEnabled, reason } : change === "featured" ? { featured: !match.featured, reason } : { visible: !match.visible, reason })}
          onDone={refresh}
        />
      )}
    </>
  );
}

export function MatchDetailView({ id }: { id: string }) {
  const { data, isPending, error, refetch } = useQuery({ queryKey: qk.match(id), queryFn: () => matchesApi.get(id), refetchInterval: 20_000 });
  useMatchEvents(id, [qk.match(id)]);

  return (
    <>
      <Link href="/matches" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-3.5" aria-hidden /> Matches
      </Link>
      {isPending ? (
        <ListSkeleton rows={4} className="h-20" />
      ) : error ? (
        <ErrorState error={error} retry={() => void refetch()} />
      ) : (
        <div className="grid gap-3">
          <PageTitle hint={`${data.format} · ${data.source} · starts ${formatDateTime(data.startTime)} · synced ${relativeTime(data.lastSyncedAt)}`} actions={<MatchControls match={data} />}>
            <span className="inline-flex items-center gap-2">
              {data.title}
              <StatusBadge status={data.status} />
            </span>
          </PageTitle>
          {data.stale && (
            <Alert>
              <AlertDescription>Data is stale: in-play markets stay suspended until the feed recovers.</AlertDescription>
            </Alert>
          )}
          <LiveState match={data} />
          <MatchDataTabs match={data} />
          <MarketsSection matchId={id} finished={["COMPLETED", "ABANDONED", "NO_RESULT"].includes(data.status)} />
        </div>
      )}
    </>
  );
}
