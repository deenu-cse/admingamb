import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { tokenRequestsApi } from "@/lib/api/endpoints";
import type { TokenRequest } from "@/lib/api/types";
import { renderApp } from "@/test/utils";
import { RequestList } from "./request-list";

vi.mock("@/lib/api/endpoints", () => ({ tokenRequestsApi: { approve: vi.fn(), reject: vi.fn(), paymentProof: vi.fn() } }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));
const approve = vi.mocked(tokenRequestsApi.approve);
const reject = vi.mocked(tokenRequestsApi.reject);

const request = (over: Partial<TokenRequest> = {}): TokenRequest => ({
  id: "r1", userId: "u1", user: { name: "Asha", email: "asha@example.com" }, amount: 500_00, note: "Ran out", paymentMethod: "QR", utr: "123456789012", status: "PENDING",
  reason: null, available: 20_00, decidedBy: null, createdAt: new Date().toISOString(), decidedAt: null, hasPaymentProof: true, ...over,
});

beforeEach(() => {
  approve.mockReset();
  reject.mockReset();
});

describe("token requests", () => {
  it("approves with the balance it will leave and an optional note", async () => {
    const user = userEvent.setup();
    approve.mockResolvedValue(request({ status: "APPROVED" }));
    renderApp(<RequestList label="Requests" requests={[request()]} />);
    expect(screen.getByText(/has 20 available/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Approve 500 tokens for Asha" }));
    expect(screen.getByText(/from 20 to 520 available/)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Note to the player/), "Enjoy");
    await user.click(screen.getByRole("button", { name: "Approve and add tokens" }));
    await waitFor(() => expect(approve).toHaveBeenCalledWith("r1", "Enjoy"));
  });

  it("needs a reason to reject", async () => {
    const user = userEvent.setup();
    reject.mockResolvedValue(request({ status: "REJECTED" }));
    renderApp(<RequestList label="Requests" requests={[request()]} />);
    await user.click(screen.getByRole("button", { name: "Reject the request from Asha" }));
    const confirm = screen.getByRole("button", { name: "Reject request" });
    expect(confirm).toBeDisabled();
    await user.type(screen.getByLabelText("Reason"), "You have plenty left");
    await user.click(confirm);
    await waitFor(() => expect(reject).toHaveBeenCalledWith("r1", "You have plenty left"));
  });

  it("shows who answered a closed request, and why", () => {
    renderApp(<RequestList label="Requests" requests={[request({ status: "REJECTED", reason: "Too soon", decidedBy: { id: "a1", name: "Ravi" }, decidedAt: new Date().toISOString() })]} />);
    expect(screen.getByText(/Rejected by Ravi .*: Too soon/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Approve/ })).not.toBeInTheDocument();
  });
});
