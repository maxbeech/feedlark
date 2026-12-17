import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import type Stripe from "stripe";
import { db, schema } from "@/lib/db";
import { getStripe, PRICE_PRO } from "@/lib/stripe";
import { revalidatePublicWorkspace } from "@/lib/revalidate";
import { removeCustomDomain } from "@/lib/custom-domains";
import { guardStripeEvent } from "../../../../lib/gate";
import { configFromEnv, trackEvent } from "@/lib/openhelm-analytics-mp";
import { EVENTS, subscriptionCanceledParams } from "@/lib/analytics-events";
import { captureServerError, captureServerMessage } from "@/lib/capture";

/** True if a subscription actually carries our Pro price (not just any product). */
function hasProPrice(sub: Stripe.Subscription): boolean {
  if (!PRICE_PRO) return true; // no price configured ⇒ single-product mode
  return sub.items?.data?.some((it) => it.price?.id === PRICE_PRO) ?? false;
}

type Target = { customerId?: string | null; workspaceId?: string | null };

async function resolveWorkspace(t: Target) {
  if (t.workspaceId) {
    return (await db.select().from(schema.workspaces).where(eq(schema.workspaces.id, t.workspaceId)).limit(1))[0] ?? null;
  }
  if (t.customerId) {
    return (await db.select().from(schema.workspaces).where(eq(schema.workspaces.stripeCustomerId, t.customerId)).limit(1))[0] ?? null;
  }
  return null;
}

/** Grant Pro: unlock features and record the active subscription. */
async function upgradeToPro(t: Target, subscriptionId: string | null) {
  const ws = await resolveWorkspace(t);
  if (!ws) return;
  await db.update(schema.workspaces)
    .set({ plan: "pro", brandingRemoved: true, aiEnabled: true, stripeSubscriptionId: subscriptionId })
    .where(eq(schema.workspaces.id, ws.id));
  revalidatePublicWorkspace(ws.slug);
}

/**
 * Revoke Pro AND clean up paid resources so nothing is given away for free:
 * lock branding/AI, drop the custom domain, and prune extra admin seats +
 * pending invites back to the single free seat (owner only).
 */
async function downgradeToFree(t: Target, reason: "canceled" | "payment_failed" | "other" = "other") {
  const ws = await resolveWorkspace(t);
  if (!ws) return;
  // Detach the host before the column is cleared, or the route and certificate
  // outlive the plan that paid for them. A failure must not fail the webhook
  // (the downgrade is what matters and Stripe would retry it for ever), so it is
  // logged for someone to clear by hand.
  if (ws.customDomain) {
    const removed = await removeCustomDomain(ws.customDomain);
    if (!removed.ok) console.error("[billing] custom domain left attached after downgrade", ws.customDomain);
  }
  await db.update(schema.workspaces)
    .set({ plan: "free", brandingRemoved: false, aiEnabled: false, customDomain: null, stripeSubscriptionId: null })
    .where(eq(schema.workspaces.id, ws.id));
  // Free is single-seat: remove every non-owner member and all pending invites.
  await db.delete(schema.workspaceMembers)
    .where(and(eq(schema.workspaceMembers.workspaceId, ws.id), ne(schema.workspaceMembers.role, "owner")));
  await db.delete(schema.invitations).where(eq(schema.invitations.workspaceId, ws.id));
  revalidatePublicWorkspace(ws.slug);

  if (reason === "canceled") {
    // This webhook is the ONLY place a genuine cancellation is knowable — the
    // buyer cancels inside Stripe's hosted portal and may never come back to
    // the app, so there is no browser to fire a client-side event from. Sent
    // via the Measurement Protocol (see openhelm-analytics-mp.ts); no-ops
    // safely (sent:false, reason:"not_configured") if GA_API_SECRET is unset,
    // never throws into the webhook response.
    const cfg = configFromEnv();
    // Never awaited: the webhook must answer Stripe even if analytics is slow.
    // An unsent event is reported to Sentry, because nothing else would notice it.
    void trackEvent(
      { ...cfg, clientId: `workspace:${ws.id}` },
      EVENTS.SUBSCRIPTION_CANCELED,
      subscriptionCanceledParams(ws.id),
    )
      .then((result) => {
        if (!result.sent && result.reason !== "not_configured") {
          captureServerMessage("subscription_canceled was not delivered to Google Analytics", {
            scope: "stripe-webhook",
            analyticsReason: result.reason,
            workspaceId: ws.id,
          });
        }
      })
      .catch((error) => captureServerError(error, { scope: "stripe-webhook-analytics" }));
  }
}

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return NextResponse.json({ error: "unconfigured" }, { status: 503 });

  const sig = req.headers.get("stripe-signature");
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig ?? "", secret);
  } catch (e) {
    return NextResponse.json({ error: `invalid_signature: ${String(e)}` }, { status: 400 });
  }

  // A Stripe webhook endpoint is registered on an ACCOUNT, so on a shared
  // account this handler is delivered every other product's events too.
  // Establish that this one is OURS — by price id, never by metadata or
  // customer — before anything below acts on it. See src/lib/gate.ts.
  const ownership = await guardStripeEvent(stripe, event);
  if (!ownership.ok) {
    console.log(ownership.message);
    return NextResponse.json({ received: true, ignored: ownership.reason });
  }

  const customerOf = (sub: Stripe.Subscription) => (typeof sub.customer === "string" ? sub.customer : sub.customer.id);

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object as Stripe.Checkout.Session;
        const paid = s.payment_status === "paid" || s.payment_status === "no_payment_required";
        if (s.mode === "subscription" && paid) {
          await upgradeToPro(
            { workspaceId: s.client_reference_id, customerId: typeof s.customer === "string" ? s.customer : s.customer?.id },
            typeof s.subscription === "string" ? s.subscription : s.subscription?.id ?? null,
          );
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const target = { customerId: customerOf(sub) };
        if ((sub.status === "active" || sub.status === "trialing") && hasProPrice(sub)) {
          await upgradeToPro(target, sub.id);
        } else if (sub.status === "past_due" || sub.status === "unpaid" || sub.status === "incomplete") {
          // Grace period: a failed/pending renewal does NOT immediately downgrade.
          // Stripe Smart Retries will recover most; final failure arrives as
          // `subscription.deleted`, which downgrades. Keep Pro for now.
        } else {
          // canceled / incomplete_expired / paused → revoke + clean up.
          await downgradeToFree(target, sub.status === "canceled" ? "canceled" : "other");
        }
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await downgradeToFree({ customerId: customerOf(sub) }, "canceled");
        break;
      }
    }

    // Stripe may redeliver. Mark the event only after the entitlement write and
    // all local cleanup have completed: recording it first would make a later
    // retry look like a duplicate after a transient database failure.
    const inserted = await db
      .insert(schema.stripeEvents)
      .values({ id: event.id, type: event.type })
      .onConflictDoNothing()
      .returning({ id: schema.stripeEvents.id });
    return NextResponse.json({ received: true, duplicate: inserted.length === 0 });
  } catch (error) {
    console.error("[stripe/webhook] entitlement sync failed", { eventId: event.id, type: event.type, error });
    captureServerError(error, { scope: "stripe-webhook", eventId: event.id, eventType: event.type });
    // A non-2xx response is Stripe's durable retry mechanism. There is no
    // completed ledger row yet, so the redelivery re-attempts the state change.
    return NextResponse.json({ error: "entitlement_sync_failed" }, { status: 500 });
  }
}
