"use client";

import { identify, track } from "@/lib/openhelm-analytics";
import type { AnalyticsIdentity } from "@/lib/analytics-events";

/**
 * Analytics consent for the journey user properties (`oh_user_ref`, `oh_plan`).
 *
 * The one switch is the localStorage key below. A consent surface sets it with
 * `setAnalyticsConsent(true|false)`; until one exists nothing sets it, so the
 * user properties are not sent. Events are unchanged by this switch.
 *
 * Why the user properties are gated and the events are not: the properties tie
 * every later event to a pseudonymous user, which is what consent is for. The
 * events themselves are the aggregate counts this product already sends.
 */
export const ANALYTICS_CONSENT_KEY = "fl_analytics_consent";

/** True only when the visitor has explicitly granted analytics consent. */
export function analyticsConsentGranted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(ANALYTICS_CONSENT_KEY) === "granted";
  } catch {
    // Storage blocked: there is no consent on record, so nothing is identified.
    return false;
  }
}

/** Record the visitor's choice. Called by the consent surface, never by journey code. */
export function setAnalyticsConsent(granted: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, granted ? "granted" : "denied");
  } catch {
    /* storage blocked: the choice cannot be remembered, so it is not applied */
  }
}

/** Set `oh_user_ref` and `oh_plan` for this visitor, only when they consented. */
export function identifyIfConsented(identity: AnalyticsIdentity): boolean {
  if (!analyticsConsentGranted()) return false;
  return identify(identity);
}

/**
 * Send a journey event that carries the user's properties.
 *
 * The properties are set first and the event second, so the event itself is
 * tagged with `oh_user_ref` and `oh_plan` (GA applies user properties to the
 * hits that follow the `set`). Pass `null` for an event with no signed-in user.
 */
export function trackAs(
  identity: AnalyticsIdentity | null | undefined,
  name: string,
  params: Record<string, unknown> = {},
): boolean {
  if (identity) identifyIfConsented(identity);
  return track(name, params);
}
