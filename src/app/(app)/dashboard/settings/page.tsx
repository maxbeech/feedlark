import { requireWorkspaceContext } from "@/lib/auth/guard";
import { WorkspaceSettingsForm } from "@/components/dashboard/workspace-settings-form";
import { BillingCard } from "@/components/dashboard/billing-card";
import { CustomDomainForm } from "@/components/dashboard/custom-domain-form";
import { PurchaseTracker } from "@/components/dashboard/purchase-tracker";
import { limitsFor, PRO_PRICE_MONTHLY } from "@/lib/plans";
import { reconcileCheckoutSuccess } from "@/lib/billing/reconcile";
import { seatUsage } from "@/lib/data/team";
import { customDomainState } from "@/lib/custom-domains";
import { analyticsUserRef, buildAnalyticsIdentity } from "@/lib/analytics-identity";
import { checkoutReturnEvent, EVENTS, type CheckoutReconcile } from "@/lib/analytics-events";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { captureServerError, captureServerMessage } from "@/lib/capture";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ upgraded?: string; session_id?: string; checkout?: string; reason?: string; portal?: string }>;
}) {
  let { user, workspace } = await requireWorkspaceContext();
  const { upgraded, session_id: sessionId, checkout, reason, portal } = await searchParams;
  let reconcile: CheckoutReconcile | undefined;
  if (upgraded && sessionId) {
    try {
      reconcile = await reconcileCheckoutSuccess(workspace, sessionId);
      ({ user, workspace } = await requireWorkspaceContext());
    } catch (error) {
      reconcile = "error";
      captureServerError(error, { scope: "billing-reconcile" });
    }
  }
  const reconciliationFailed = reconcile === "error";
  // A cancel, a failed start or an unconfirmed return each send one event.
  const returned = checkoutReturnEvent({ checkout, reason, upgraded, sessionId, reconcile });
  // An unconfirmed return is a paying customer without Pro: the event goes to
  // analytics and the same reason goes to Sentry. A reconcile error was already
  // captured above with its exception, so it is not reported twice.
  if (returned?.name === EVENTS.PURCHASE_CONFIRMATION_FAILED && reconcile !== "error") {
    captureServerMessage("Checkout return was not confirmed", {
      scope: "billing-reconcile",
      reason: String(returned.params.reason),
    });
  }
  const seats = (await seatUsage(workspace.id)).members;
  const domain = workspace.customDomain ? await customDomainState(workspace.customDomain) : null;
  // Signed-in identity for events that fire on this load. The layout's
  // SessionAnalytics can render before a just-confirmed upgrade, so the page
  // carries its own identity into the events it sends.
  const identity = buildAnalyticsIdentity(user.id, workspace.plan);

  return (
    <div className="mx-auto max-w-3xl">
      {/* Only fires once reconcileCheckoutSuccess() has actually verified the
          Checkout Session against Stripe above — never on the bare query
          param, which a user could type into the URL bar themselves. */}
      <PurchaseTracker
        fire={reconcile === "reconciled"}
        identity={{ userRef: analyticsUserRef(user.id), plan: "paid" }}
        sessionId={sessionId ?? ""}
        priceMonthly={PRO_PRICE_MONTHLY}
        seats={seats}
      />
      {returned && <TrackOnMount name={returned.name} params={returned.params} identity={identity} />}
      <h1 className="font-display text-2xl font-semibold tracking-tightest text-ink">Settings</h1>
      {checkout === "failed" && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          We couldn&apos;t start checkout. Nothing was charged. Please try again in a moment.
        </p>
      )}
      {portal === "failed" && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          We couldn&apos;t open billing just now. Nothing has changed. Please try again in a moment.
        </p>
      )}
      {upgraded && (
        <div className="mt-4 rounded-xl border border-spruce-100 bg-spruce-50 px-4 py-3 text-sm font-medium text-spruce-700">
          Welcome to Pro. Team seats, private boards, custom domains and more are now unlocked.
        </div>
      )}
      {reconciliationFailed && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          Your payment is being confirmed. Your card was not charged again; refresh shortly or contact support with your Stripe receipt if Pro is still unavailable.
        </p>
      )}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <WorkspaceSettingsForm workspaceId={workspace.id} name={workspace.name} accentColor={workspace.accentColor} />
        <BillingCard plan={workspace.plan} seats={seats} />
        <CustomDomainForm
          workspaceId={workspace.id}
          current={workspace.customDomain}
          isPro={limitsFor(workspace.plan).canCustomDomain}
          record={domain?.record ?? null}
          certificate={domain?.certificate ?? null}
          identity={identity}
        />
      </div>
    </div>
  );
}
