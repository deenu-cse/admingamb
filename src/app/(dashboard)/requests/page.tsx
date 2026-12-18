import type { Metadata } from "next";
import { TokenRequestsView } from "@/components/requests/token-requests-view";

export const metadata: Metadata = { title: "Deposits" };

export default function TokenRequestsPage() {
  return <TokenRequestsView />;
}
