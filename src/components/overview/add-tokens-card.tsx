"use client";

import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, Search } from "lucide-react";
import { useId, useState } from "react";
import { StatusBadge } from "@/components/common/status-badge";
import { AdjustDialog } from "@/components/users/adjust-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDebounced } from "@/hooks/use-debounced";
import { usersApi } from "@/lib/api/endpoints";
import type { UserRow } from "@/lib/api/types";
import { formatTokens } from "@/lib/format";
import { qk } from "@/lib/query-keys";

/** Find a player and add or remove tokens without leaving the overview. */
export function AddTokensCard() {
  const id = useId();
  const [search, setSearch] = useState("");
  const [adjust, setAdjust] = useState<{ user: UserRow; direction: "credit" | "debit" } | null>(null);
  const q = useDebounced(search.trim());
  const query = { q, role: "user", limit: 5 };
  const results = useQuery({ queryKey: qk.users(query), queryFn: () => usersApi.list(query), enabled: q.length >= 2 });

  return (
    <Card className="gap-3 p-4">
      <div>
        <h2 className="font-semibold">Add or remove tokens</h2>
        <p className="text-sm text-muted-foreground">Find a player by name, email or id.</p>
      </div>
      <div className="relative">
        <Label htmlFor={id} className="sr-only">
          Find a player
        </Label>
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input id={id} type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, email or user id" className="pl-8" autoComplete="off" />
      </div>
      {q.length >= 2 && (
        <ul aria-label="Matching players" className="divide-y rounded-lg border">
          {results.isPending ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">Searching…</li>
          ) : results.error ? (
            <li className="px-3 py-2 text-sm text-destructive">Search failed. Try again.</li>
          ) : results.data.items.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">No player matches &ldquo;{q}&rdquo;.</li>
          ) : (
            results.data.items.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {u.name} {u.status !== "active" && <StatusBadge status={u.status} className="ml-1" />}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {u.email} · {formatTokens(u.balance - u.locked)} available
                  </p>
                </div>
                <Button size="sm" onClick={() => setAdjust({ user: u, direction: "credit" })} aria-label={`Add tokens to ${u.name}`}>
                  <Plus className="size-3.5" aria-hidden /> Add
                </Button>
                <Button size="sm" variant="outline" onClick={() => setAdjust({ user: u, direction: "debit" })} aria-label={`Remove tokens from ${u.name}`}>
                  <Minus className="size-3.5" aria-hidden /> Remove
                </Button>
              </li>
            ))
          )}
        </ul>
      )}
      {adjust && (
        <AdjustDialog
          userId={adjust.user.id}
          userName={adjust.user.name}
          direction={adjust.direction}
          available={adjust.user.balance - adjust.user.locked}
          onClose={() => setAdjust(null)}
        />
      )}
    </Card>
  );
}
