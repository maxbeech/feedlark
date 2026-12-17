// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * The journey user properties may only go out after the visitor has consented,
 * and they must go out before the event they describe. Both are checked against
 * the dataLayer the shared client writes to, the same way gtag.js reads it.
 */

const isArguments = (v: unknown) => Object.prototype.toString.call(v) === "[object Arguments]";
const commands = (layer: unknown[]) => layer.map((entry) => Array.from(entry as ArrayLike<unknown>));

function fakeWindow(storage: Record<string, string> | "blocked") {
  const win = {
    dataLayer: [] as unknown[],
    location: { href: "https://feedlark.test/dashboard" },
    localStorage:
      storage === "blocked"
        ? {
            getItem: () => {
              throw new Error("SecurityError");
            },
            setItem: () => {
              throw new Error("SecurityError");
            },
          }
        : {
            getItem: (k: string) => (k in storage ? storage[k] : null),
            setItem: (k: string, v: string) => {
              storage[k] = v;
            },
          },
  };
  return win;
}

const IDENTITY = { userRef: "12b9377cbe7e5c94", plan: "paid" } as const;

describe("analytics consent and journey ordering", () => {
  const original = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  beforeEach(() => {
    vi.resetModules();
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-TEST12345";
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    if (original === undefined) delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    else process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = original;
  });

  it("sends no user properties when the visitor has not consented, and still sends the event", async () => {
    const win = fakeWindow({});
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", { title: "T" });
    const { trackAs } = await import("@/lib/analytics-consent");

    expect(trackAs(IDENTITY, "purchase", { currency: "USD" })).toBe(true);

    expect(commands(win.dataLayer)).toEqual([["event", "purchase", { currency: "USD" }]]);
    for (const entry of win.dataLayer) expect(isArguments(entry)).toBe(true);
  });

  it("does not treat a denied choice as consent", async () => {
    const win = fakeWindow({ fl_analytics_consent: "denied" });
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", { title: "T" });
    const { analyticsConsentGranted, identifyIfConsented } = await import("@/lib/analytics-consent");

    expect(analyticsConsentGranted()).toBe(false);
    expect(identifyIfConsented(IDENTITY)).toBe(false);
    expect(win.dataLayer).toEqual([]);
  });

  it("sets oh_user_ref and oh_plan before the event once consent is granted", async () => {
    const win = fakeWindow({});
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", { title: "T" });
    const { setAnalyticsConsent, trackAs } = await import("@/lib/analytics-consent");

    setAnalyticsConsent(true);
    trackAs(IDENTITY, "purchase", { transaction_id: "cs_1" });

    expect(commands(win.dataLayer)).toEqual([
      ["set", "user_properties", { oh_user_ref: "12b9377cbe7e5c94", oh_plan: "paid" }],
      ["event", "purchase", { transaction_id: "cs_1" }],
    ]);
  });

  it("re-sets the plan when the same page identifies a later plan, last write wins", async () => {
    const win = fakeWindow({ fl_analytics_consent: "granted" });
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", { title: "T" });
    const { identifyIfConsented } = await import("@/lib/analytics-consent");

    identifyIfConsented({ userRef: "12b9377cbe7e5c94", plan: "free" });
    identifyIfConsented(IDENTITY);

    const sets = commands(win.dataLayer).filter((c) => c[1] === "user_properties");
    expect(sets.map((c) => (c[2] as { oh_plan: string }).oh_plan)).toEqual(["free", "paid"]);
  });

  it("sends a signed-out event with no user properties at all", async () => {
    const win = fakeWindow({ fl_analytics_consent: "granted" });
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", { title: "T" });
    const { trackAs } = await import("@/lib/analytics-consent");

    trackAs(null, "post_submitted", { board_id: "b1" });

    expect(commands(win.dataLayer)).toEqual([["event", "post_submitted", { board_id: "b1" }]]);
  });

  it("treats blocked storage as no consent on record, so nothing is identified", async () => {
    const win = fakeWindow("blocked");
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", { title: "T" });
    const { analyticsConsentGranted, setAnalyticsConsent, trackAs } = await import("@/lib/analytics-consent");

    setAnalyticsConsent(true);
    expect(analyticsConsentGranted()).toBe(false);
    trackAs(IDENTITY, "login", { method: "password" });
    expect(commands(win.dataLayer)).toEqual([["event", "login", { method: "password" }]]);
  });

  it("is a no-op when no measurement id is configured", async () => {
    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    const win = fakeWindow({ fl_analytics_consent: "granted" });
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", { title: "T" });
    const { trackAs } = await import("@/lib/analytics-consent");

    expect(trackAs(IDENTITY, "purchase", {})).toBe(false);
    expect(win.dataLayer).toEqual([]);
  });

  it("records nothing on the server, where there is no window", async () => {
    vi.stubGlobal("window", undefined);
    const { analyticsConsentGranted, trackAs } = await import("@/lib/analytics-consent");

    expect(analyticsConsentGranted()).toBe(false);
    expect(trackAs(IDENTITY, "purchase", {})).toBe(false);
  });
});
