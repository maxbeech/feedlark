"use client";

import { useEffect, useRef } from "react";
import { trackAs } from "@/lib/analytics-consent";
import { EVENTS, emailConfirmedParams, type AnalyticsIdentity } from "@/lib/analytics-events";
import { firstTime } from "@/lib/analytics-once";

/**
 * Fires `email_confirmed` once when /api/auth/verify lands the user on
 * `/dashboard?email_confirmed=1`. Renders nothing.
 *
 * This is the confirmed step of the acquisition funnel. Before it existed the
 * sign_up event fired on /check-email, before the link was clicked, and the
 * confirmed landing had no marker, so confirmation could only be inferred.
 * The event is remembered per user ref, so a reload of the landing page does
 * not repeat it, and it carries the user's properties (consent-gated).
 */
export function EmailConfirmedTracker({
  fire,
  identity,
}: {
  fire: boolean;
  identity?: AnalyticsIdentity | null;
}) {
  const sent = useRef(false);
  useEffect(() => {
    if (!fire || sent.current) return;
    sent.current = true;
    if (identity && !firstTime("local", `fl_email_confirmed:${identity.userRef}`)) return;
    trackAs(identity, EVENTS.EMAIL_CONFIRMED, emailConfirmedParams());
  }, [fire, identity]);
  return null;
}
