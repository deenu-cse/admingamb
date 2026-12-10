"use client";

import { useQuery } from "@tanstack/react-query";
import { tokenRequestsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { useAdminEvents } from "./use-live-refresh";

const PENDING = { status: "PENDING", limit: 50 };

/** The oldest waiting token requests (up to 50), kept fresh by the staff socket. */
export function usePendingRequests(enabled = true) {
  useAdminEvents(["admin:token-request"], [qk.tokenRequestsAll], { enabled, ms: 1000 });
  return useQuery({ queryKey: qk.tokenRequests(PENDING), queryFn: () => tokenRequestsApi.list(PENDING), enabled, refetchInterval: 60_000 });
}
