"use client";

import { useState } from "react";
import { FilterChips } from "@/components/common/filter-chips";
import { EmptyState, ErrorState, ListSkeleton, LoadMore, PageTitle } from "@/components/common/states";
import { useAdminEvents } from "@/hooks/use-live-refresh";
import { usePaged } from "@/hooks/use-paged";
import { tokenRequestsApi } from "@/lib/api/endpoints";
import type { TokenRequestStatus } from "@/lib/api/types";
import { qk } from "@/lib/query-keys";
import { RequestList } from "./request-list";

const FILTERS: Array<{ value: TokenRequestStatus | ""; label: string }> = [
  { value: "PENDING", label: "Waiting" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "", label: "All" },
];

export function TokenRequestsView() {
  const [status, setStatus] = useState<TokenRequestStatus | "">("PENDING");
  const query = { status };
  const list = usePaged(qk.tokenRequests(query), (cursor) => tokenRequestsApi.list({ ...query, cursor, limit: 25 }));
  useAdminEvents(["admin:token-request"], [qk.tokenRequestsAll], { ms: 1000 });

  return (
    <>
      <PageTitle hint="Players ask for more play tokens here. Approving adds them straight away; rejecting sends the player your reason.">Token requests</PageTitle>
      <div className="mb-3">
        <FilterChips label="Show requests" value={status} options={FILTERS} onChange={setStatus} />
      </div>
      {list.isPending ? (
        <ListSkeleton rows={4} className="h-16" />
      ) : list.error ? (
        <ErrorState error={list.error} retry={() => void list.refetch()} />
      ) : list.items.length === 0 ? (
        <EmptyState title={status === "PENDING" ? "Nothing waiting" : "No requests"} hint={status === "PENDING" ? "New requests show up here the moment a player sends one." : undefined} />
      ) : (
        <>
          <RequestList label="Token requests" requests={list.items} />
          <LoadMore hasNext={list.hasNextPage} loading={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()} />
        </>
      )}
    </>
  );
}
