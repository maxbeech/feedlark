// @vitest-environment node
import { describe, expect, it, vi, beforeEach } from "vitest";
import { SignJWT } from "jose";

/*
 * Pins three rules this journey depends on:
 *  - page_path never carries a doubled query (GA4 showed /dashboard?created=1?created=1)
 *  - the confirm-email redirect carries the marker the email_confirmed step reads
 *  - the user ref is the first 16 hex of SHA-256 over the raw id (vector computed
 *    independently with node's crypto, not copied from the implementation)
 */

const isArguments = (v: unknown) => Object.prototype.toString.call(v) === "[object Arguments]";

describe("canonicalPagePath", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/dashboard?created=1", "/dashboard?created=1"],
    ["/dashboard?created=1?created=1", "/dashboard?created=1"],
    ["/dashboard?signed_in=abc?signed_in=abc", "/dashboard?signed_in=abc"],
    ["/dashboard?", "/dashboard"],
  ])("normalises %s to %s", async (input, expected) => {
    const { canonicalPagePath } = await import("@/lib/openhelm-analytics");
    expect(canonicalPagePath(input), `input=${input}`).toBe(expected);
  });
});

describe("trackPageView sends one query", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-TEST12345";
  });

  it("puts the normalised path in page_path", async () => {
    const win = { dataLayer: [] as unknown[], location: { href: "https://feedlark.test/dashboard" } };
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", { title: "Boards" });
    const { trackPageView } = await import("@/lib/openhelm-analytics");
    trackPageView("/dashboard?created=1?created=1");
    const cmd = Array.from(win.dataLayer[0] as ArrayLike<unknown>);
    expect(isArguments(win.dataLayer[0])).toBe(true);
    expect(cmd[2]).toMatchObject({ page_path: "/dashboard?created=1" });
    vi.unstubAllGlobals();
  });
});

describe("email confirmation marker", () => {
  it("lands the confirmed user on /dashboard with the marker, keeping no other query", async () => {
    const { emailConfirmedLandingPath, EVENTS, emailConfirmedParams, EMAIL_CONFIRMED_PARAM } = await import("@/lib/analytics-events");
    expect(EMAIL_CONFIRMED_PARAM).toBe("email_confirmed");
    expect(emailConfirmedLandingPath()).toBe("/dashboard?email_confirmed=1");
    expect(EVENTS.EMAIL_CONFIRMED).toBe("email_confirmed");
    expect(emailConfirmedParams()).toEqual({ method: "email" });
  });
});

describe("GET /api/auth/verify", () => {
  const secret = new TextEncoder().encode("test-only-verify-secret-0123456789abcdef");

  beforeEach(() => {
    vi.resetModules();
    vi.doMock("@/lib/auth/session", () => ({
      authSecret: () => secret,
      setSessionCookie: async () => {},
    }));
    vi.doMock("@/lib/db", () => ({
      db: {
        select: () => ({ from: () => ({ where: () => ({ limit: async () => [{ id: "u1", emailVerified: true }] }) }) }),
        update: () => ({ set: () => ({ where: async () => undefined }) }),
      },
      schema: { users: { id: "id", emailVerified: "emailVerified" } },
    }));
  });

  it("redirects a valid confirmation to the dashboard with email_confirmed=1", async () => {
    const token = await new SignJWT({ purpose: "verify", uid: "u1" })
      .setProtectedHeader({ alg: "HS256" }).setExpirationTime("1h").sign(secret);
    const { GET } = await import("@/app/api/auth/verify/route");
    const res = await GET(new Request(`https://feedlark.test/api/auth/verify?token=${token}`));
    expect(res.status, "status").toBe(303);
    expect(res.headers.get("location") ?? "").toMatch(/\/dashboard\?email_confirmed=1$/);
  });

  it("sends an invalid token to login without the marker", async () => {
    const { GET } = await import("@/app/api/auth/verify/route");
    const res = await GET(new Request("https://feedlark.test/api/auth/verify?token=bad"));
    expect(res.headers.get("location") ?? "").toMatch(/\/login\?verify=invalid$/);
  });
});

describe("user ref test vector", () => {
  it("hashes user-123 to the first 16 hex of SHA-256 (independently computed: fcdec6df4d44dbc6)", async () => {
    const { analyticsUserRef } = await import("@/lib/analytics-identity");
    expect(analyticsUserRef("user-123")).toBe("fcdec6df4d44dbc6");
  });
});
