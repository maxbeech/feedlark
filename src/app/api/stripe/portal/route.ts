import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getActiveWorkspaceForUser } from "@/lib/data/team";
import { getStripe, stripeEnabled } from "@/lib/stripe";
import { absoluteUrl } from "@/lib/utils";
import { captureServerError, captureServerMessage } from "@/lib/capture";

/**
 * A form POST has no client to show an error to, so a failed hand-off to the
 * billing portal returns to settings with a marker that explains it. Nothing
 * was changed, and the failure is in Sentry.
 */
const portalFailed = () => NextResponse.redirect(absoluteUrl("/dashboard/settings?portal=failed"), 303);

export async function POST() {
  const stripe = getStripe();
  if (!stripeEnabled || !stripe) {
    captureServerMessage("Billing portal refused: billing is not configured", { scope: "stripe-portal", reason: "billing_unconfigured" });
    return portalFailed();
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(absoluteUrl("/login"), 303);
  const ws = await getActiveWorkspaceForUser(user.id);
  if (!ws?.stripeCustomerId) return NextResponse.redirect(absoluteUrl("/dashboard/settings"), 303);

  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: ws.stripeCustomerId,
      return_url: absoluteUrl("/dashboard/settings"),
    });
    return NextResponse.redirect(session.url, 303);
  } catch (error) {
    captureServerError(error, { scope: "stripe-portal" });
    return portalFailed();
  }
}
