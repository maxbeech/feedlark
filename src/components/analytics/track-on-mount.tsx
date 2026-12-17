"use client";

import { useEffect, useRef } from "react";
import { trackAs } from "@/lib/analytics-consent";
import type { AnalyticsIdentity } from "@/lib/analytics-events";

/**
 * Reports one event when the page it sits on loads. Renders nothing.
 * Used for what a redirect marked with a query flag (checkout cancelled or
 * failed) and for impressions such as a Pro upgrade prompt. GA counts users, so
 * a reload that repeats the event does not change a funnel.
 *
 * Pass `identity` on a signed-in page. This child's effect runs before the
 * layout's SessionAnalytics effect on the same load, so without it the event
 * would go out before `oh_user_ref` and `oh_plan` are set.
 */
export function TrackOnMount({
  name,
  params = {},
  identity,
}: {
  name: string;
  params?: Record<string, unknown>;
  identity?: AnalyticsIdentity | null;
}) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    trackAs(identity, name, params);
  }, []);
  return null;
}
