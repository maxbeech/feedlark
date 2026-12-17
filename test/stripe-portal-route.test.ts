// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/*
 * billing_portal_opened is sent on the click that POSTs here. If the portal
 * cannot be opened the buyer must land back on settings with a message, not a
 * raw JSON error or a server error page, and the failure must reach Sentry.
 */

const state = vi.hoisted(() => ({
  enabled: true,
  user: { id: "usr_1", email: "a@example.com" } as { id: string; email: string } | null,
  customerId: "cus_1" as string | null,
  create: vi.fn(),
  captureServerError: vi.fn(),
  captureServerMessage: vi.fn(),
}));

vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({ billingPortal: { sessions: { create: state.create } } }),
  get stripeEnabled() {
    return state.enabled;
  },
}));
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: async () => state.user }));
vi.mock("@/lib/data/team", () => ({
  getActiveWorkspaceForUser: async () => (state.customerId ? { id: "ws_1", stripeCustomerId: state.customerId } : { id: "ws_1", stripeCustomerId: null }),
}));
vi.mock("@/lib/capture", () => ({ captureServerError: state.captureServerError, captureServerMessage: state.captureServerMessage }));

import { POST } from "@/app/api/stripe/portal/route";

const location = (res: Response) => new URL(res.headers.get("location")!);

beforeEach(() => {
  vi.clearAllMocks();
  state.enabled = true;
  state.user = { id: "usr_1", email: "a@example.com" };
  state.customerId = "cus_1";
  state.create = vi.fn().mockResolvedValue({ url: "https://billing.stripe.com/p/session/bps_1" });
});

describe("POST /api/stripe/portal", () => {
  it("sends the buyer to the Stripe billing portal", async () => {
    const res = await POST();
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("https://billing.stripe.com/p/session/bps_1");
    expect(state.create).toHaveBeenCalledWith(expect.objectContaining({ customer: "cus_1" }));
  });

  it("returns to settings with a failure marker when Stripe refuses to open the portal", async () => {
    const boom = new Error("Stripe is down");
    state.create = vi.fn().mockRejectedValue(boom);
    const res = await POST();

    expect(res.status).toBe(303);
    expect(location(res).pathname).toBe("/dashboard/settings");
    expect(location(res).searchParams.get("portal")).toBe("failed");
    expect(state.captureServerError).toHaveBeenCalledWith(boom, { scope: "stripe-portal" });
  });

  it("returns to settings with a failure marker when billing is not configured, not a JSON error", async () => {
    state.enabled = false;
    const res = await POST();

    expect(res.status).toBe(303);
    expect(location(res).searchParams.get("portal")).toBe("failed");
    expect(state.captureServerMessage).toHaveBeenCalledWith(
      "Billing portal refused: billing is not configured",
      { scope: "stripe-portal", reason: "billing_unconfigured" },
    );
    expect(state.create).not.toHaveBeenCalled();
  });

  it("sends a workspace with no billing customer back to settings without a failure", async () => {
    state.customerId = null;
    const res = await POST();
    expect(location(res).pathname).toBe("/dashboard/settings");
    expect(location(res).searchParams.get("portal")).toBeNull();
    expect(state.captureServerError).not.toHaveBeenCalled();
  });
});
