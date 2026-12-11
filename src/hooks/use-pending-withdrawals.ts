"use client";

import { useQuery } from "@tanstack/react-query";
import { withdrawalsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { useAdminEvents } from "./use-live-refresh";

export function usePendingWithdrawals(enabled = true) {
  useAdminEvents(["admin:withdrawal"], [qk.withdrawalsAll], { enabled, ms: 1000 });
  return useQuery({ queryKey: [...qk.withdrawalsAll, "pending-count"], queryFn: withdrawalsApi.pendingCount, enabled, refetchInterval: 60_000 });
}
