// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/*
 * subscription_canceled is sent from the webhook through the Measurement
 * Protocol. It is the only record of a cancellation the buyer made in Stripe's
 * portal, so an event that was not accepted must reach Sentry, and the webhook
 * must still acknowledge Stripe.
 */

const { constructEvent, trackEvent, captureServerMessage, captureServerError } = vi.hoisted(() => ({
  constructEvent: vi.fn(),
  trackEvent: vi.fn(),
  captureServerMessage: vi.fn(),
  captureServerError: vi.fn(),
}));

vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({ webhooks: { constructEvent } }),
  PRICE_PRO: "price_pro",
}));
vi.mock("@/lib/gate", () => ({ guardStripeEvent: async () => ({ ok: true, reason: "owned", message: "test" }) }));
vi.mock("@/lib/revalidate", () => ({ revalidatePublicWorkspace: vi.fn() }));
vi.mock("@/lib/custom-domains", () => ({ removeCustomDomain: vi.fn() }));
vi.mock("@/lib/openhelm-analytics-mp", () => ({ configFromEnv: () => ({}), trackEvent }));
vi.mock("@/lib/capture", () => ({ captureServerMessage, captureServerError }));
vi.mock("@/lib/db", () => ({
  schema: {
    workspaces: { id: "id", stripeCustomerId: "stripe_customer_id" },
    stripeEvents: { id: "id" },
    workspaceMembers: { workspaceId: "workspace_id", role: "role" },
    invitations: { workspaceId: "workspace_id" },
  },
  db: {
    select: () => ({ from: () => ({ where: () => ({ limit: async () => [{ id: "ws_1", slug: "acme", customDomain: null }] }) }) }),
    update: () => ({ set: () => ({ where: async () => undefined }) }),
    delete: () => ({ where: async () => undefined }),
    insert: () => ({ values: () => ({ onConflictDoNothing: () => ({ returning: async () => [{ id: "evt_1" }] }) }) }),
  },
}));

import { POST } from "@/app/api/stripe/webhook/route";

const cancelEvent = {
  id: "evt_cancel",
  type: "customer.subscription.deleted",
  data: { object: { id: "sub_1", customer: "cus_1", status: "canceled", items: { data: [] } } },
};

const request = () =>
  new Request("https://feedlark.test/api/stripe/webhook", {
    method: "POST",
    headers: { "stripe-signature": "t=1,v1=signature" },
    body: "{}",
  });

beforeEach(() => {
  vi.clearAllMocks();
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
  constructEvent.mockReturnValue(cancelEvent);
});

describe("subscription_canceled delivery", () => {
  it("reports a cancellation Google Analytics did not accept, and still acknowledges Stripe", async () => {
    trackEvent.mockResolvedValue({ sent: false, reason: "error", error: "HTTP 500" });
    const res = await POST(request());
    await new Promise((resolve) => setImmediate(resolve));

    expect(res.status).toBe(200);
    expect(trackEvent).toHaveBeenCalledWith(expect.anything(), "subscription_canceled", { workspace_id: "ws_1" });
    expect(captureServerMessage).toHaveBeenCalledWith(
      "subscription_canceled was not delivered to Google Analytics",
      expect.objectContaining({ scope: "stripe-webhook", analyticsReason: "error", workspaceId: "ws_1" }),
    );
  });

  it("says nothing when the event was accepted", async () => {
    trackEvent.mockResolvedValue({ sent: true, events: 1 });
    await POST(request());
    await new Promise((resolve) => setImmediate(resolve));

    expect(captureServerMessage).not.toHaveBeenCalled();
    expect(captureServerError).not.toHaveBeenCalled();
  });

  it("does not report analytics that was never configured, which is an expected state", async () => {
    trackEvent.mockResolvedValue({ sent: false, reason: "not_configured" });
    await POST(request());
    await new Promise((resolve) => setImmediate(resolve));

    expect(captureServerMessage).not.toHaveBeenCalled();
  });

  it("reports a thrown analytics error without failing the webhook", async () => {
    const boom = new Error("network down");
    trackEvent.mockRejectedValue(boom);
    const res = await POST(request());
    await new Promise((resolve) => setImmediate(resolve));

    expect(res.status).toBe(200);
    expect(captureServerError).toHaveBeenCalledWith(boom, { scope: "stripe-webhook-analytics" });
  });
});
