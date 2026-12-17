// @vitest-environment node
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

/*
 * The settings page is where a checkout comes back. It must report an
 * unconfirmed return to Sentry as well as to analytics, must not report the
 * same failure twice, and must tell the buyer about a failed billing hand-off.
 * The page is a server component, so the test walks the element tree it returns.
 */

const state = vi.hoisted(() => ({
  reconcile: vi.fn(),
  captureServerError: vi.fn(),
  captureServerMessage: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({
  requireWorkspaceContext: async () => ({
    user: { id: "usr_1", email: "a@example.com", name: "A" },
    workspace: { id: "ws_1", slug: "acme", name: "Acme", plan: "free", accentColor: null, customDomain: null, stripeCustomerId: "cus_1" },
  }),
}));
vi.mock("@/lib/billing/reconcile", () => ({ reconcileCheckoutSuccess: (...args: unknown[]) => state.reconcile(...args) }));
vi.mock("@/lib/data/team", () => ({ seatUsage: async () => ({ members: 1, invites: 0, used: 1 }) }));
vi.mock("@/lib/custom-domains", () => ({ customDomainState: async () => null }));
vi.mock("@/lib/capture", () => ({ captureServerError: state.captureServerError, captureServerMessage: state.captureServerMessage }));
vi.mock("@/components/dashboard/workspace-settings-form", () => ({ WorkspaceSettingsForm: () => null }));
vi.mock("@/components/dashboard/billing-card", () => ({ BillingCard: () => null }));
vi.mock("@/components/dashboard/custom-domain-form", () => ({ CustomDomainForm: () => null }));
vi.mock("@/components/dashboard/purchase-tracker", () => ({ PurchaseTracker: () => null }));

import SettingsPage from "@/app/(app)/dashboard/settings/page";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { analyticsUserRef } from "@/lib/analytics-identity";

function elements(node: ReactNode, out: ReactElement<Record<string, unknown>>[] = []): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) node.forEach((n) => elements(n, out));
  else if (isValidElement<Record<string, unknown>>(node)) {
    out.push(node);
    elements(node.props.children as ReactNode, out);
  }
  return out;
}

function text(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(text).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return text(node.props.children);
  return "";
}

async function render(query: Record<string, string>) {
  const tree = await (SettingsPage as unknown as (p: { searchParams: Promise<Record<string, string>> }) => Promise<ReactNode>)({
    searchParams: Promise.resolve(query),
  });
  return tree;
}

beforeEach(() => {
  vi.clearAllMocks();
  state.reconcile = vi.fn();
});

describe("settings page: unconfirmed checkout return", () => {
  it("sends an unconfirmed return to Sentry and to analytics, with the same reason", async () => {
    state.reconcile = vi.fn().mockResolvedValue("not_paid");
    const tree = await render({ upgraded: "1", session_id: "cs_1" });

    expect(state.captureServerMessage).toHaveBeenCalledWith(
      "Checkout return was not confirmed",
      { scope: "billing-reconcile", reason: "payment_not_confirmed" },
    );
    const tracked = elements(tree).filter((e) => e.type === TrackOnMount);
    expect(tracked).toHaveLength(1);
    expect(tracked[0].props).toMatchObject({
      name: "purchase_confirmation_failed",
      params: { reason: "payment_not_confirmed" },
    });
  });

  it("reports a reconcile exception once, to Sentry with its error, not as a second message", async () => {
    const boom = new Error("Stripe timeout");
    state.reconcile = vi.fn().mockRejectedValue(boom);
    const tree = await render({ upgraded: "1", session_id: "cs_1" });

    expect(state.captureServerError).toHaveBeenCalledWith(boom, { scope: "billing-reconcile" });
    expect(state.captureServerMessage).not.toHaveBeenCalled();
    const tracked = elements(tree).find((e) => e.type === TrackOnMount);
    expect(tracked?.props).toMatchObject({ name: "purchase_confirmation_failed", params: { reason: "confirmation_unavailable" } });
  });

  it("reports nothing for a confirmed purchase, which PurchaseTracker sends instead", async () => {
    state.reconcile = vi.fn().mockResolvedValue("reconciled");
    const tree = await render({ upgraded: "1", session_id: "cs_1" });

    expect(state.captureServerMessage).not.toHaveBeenCalled();
    expect(state.captureServerError).not.toHaveBeenCalled();
    expect(elements(tree).some((e) => e.type === TrackOnMount)).toBe(false);
  });

  it("gives the event the signed-in identity so it carries oh_user_ref and oh_plan", async () => {
    state.reconcile = vi.fn().mockResolvedValue("not_entitled");
    const tree = await render({ upgraded: "1", session_id: "cs_1" });
    const tracked = elements(tree).find((e) => e.type === TrackOnMount);

    expect(tracked?.props.identity).toEqual({ userRef: analyticsUserRef("usr_1"), plan: "free" });
  });
});

describe("settings page: failed billing hand-off", () => {
  it("tells the buyer the billing portal could not open, and that nothing changed", async () => {
    state.reconcile = vi.fn();
    const tree = await render({ portal: "failed" });
    expect(text(tree)).toContain("We couldn't open billing just now. Nothing has changed.");
  });

  it("shows no billing notice on a plain visit", async () => {
    state.reconcile = vi.fn();
    const tree = await render({});
    expect(text(tree)).not.toContain("open billing");
    expect(state.captureServerMessage).not.toHaveBeenCalled();
  });
});
