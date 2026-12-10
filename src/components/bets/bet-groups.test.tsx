import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AdminBet, BetLeg } from "@/lib/api/types";
import { renderApp } from "@/test/utils";
import { BetGroups, betPnl, groupByMatch } from "./bet-groups";

vi.mock("@/lib/api/endpoints", () => ({ betsApi: { voidBet: vi.fn() } }));

const leg = (matchId: string, matchTitle: string): BetLeg => ({
  matchId, marketId: "m", selectionId: "s", matchTitle, marketType: "MATCH_WINNER", marketName: "Match Odds", selectionName: "India", line: null, odds: 200, inPlay: false, result: "PENDING",
});
const bet = (over: Partial<AdminBet>): AdminBet => ({
  id: Math.random().toString(36), userId: "u1", user: null, ip: null, kind: "SINGLE", side: "BACK", status: "ACCEPTED", stake: 100_00, liability: 100_00, odds: 200,
  potentialReturn: 200_00, payout: 0, legs: [leg("x1", "India v Australia")], placedAt: "2026-12-01T10:00:00Z", settledAt: null, rejectReason: null, voidReason: null, ...over,
});

describe("bet groups", () => {
  it("puts each match's bets together and combos in their own group", () => {
    const groups = groupByMatch([
      bet({}),
      bet({ legs: [leg("x2", "Kuwait v Thailand")] }),
      bet({ kind: "ACCA", legs: [leg("x1", "India v Australia"), leg("x2", "Kuwait v Thailand")] }),
      bet({ status: "WON", payout: 200_00 }),
    ]);
    expect(groups.map((g) => [g.title, g.bets.length])).toEqual([["India v Australia", 2], ["Kuwait v Thailand", 1], ["Combo bets", 1]]);
  });

  it("counts a lay's result against its liability", () => {
    expect(betPnl(bet({ side: "LAY", status: "LOST", stake: 100_00, liability: 23_00, payout: 0 }))).toBe(-23_00);
    expect(betPnl(bet({ status: "WON", payout: 200_00 }))).toBe(100_00);
  });

  it("shows open bets with a void button and settled ones with what they made", () => {
    renderApp(<BetGroups bets={[bet({}), bet({ status: "WON", payout: 250_00 }), bet({ side: "LAY", status: "LOST", liability: 23_00 })]} />);
    const card = screen.getByRole("region", { name: "India v Australia" });
    expect(within(card).getByText(/3 bets · staked 300 · 100 open · result/)).toBeInTheDocument();
    expect(within(card).getByText("+150")).toBeInTheDocument();
    expect(within(card).getByText("−23")).toBeInTheDocument();
    expect(within(card).getAllByRole("button", { name: "Void" })).toHaveLength(1);
  });
});
