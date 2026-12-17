// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const state = vi.hoisted(() => ({
  allowed: true,
  user: null as { id: string; passwordHash: string; emailVerified: boolean } | null,
  passwordOk: true,
  sendEmail: vi.fn(),
  captureServerError: vi.fn(),
}));

class Redirect extends Error {
  constructor(public url: string) {
    super("NEXT_REDIRECT");
  }
}

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Redirect(url);
  },
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ set: vi.fn(), get: vi.fn(), delete: vi.fn() }) }));
vi.mock("@/lib/db", () => ({
  schema: { users: { id: "id", email: "email" } },
  db: {
    select: () => ({ from: () => ({ where: () => ({ limit: async () => (state.user ? [state.user] : []) }) }) }),
    insert: () => ({ values: async () => undefined }),
    update: () => ({ set: () => ({ where: async () => undefined }) }),
  },
}));
vi.mock("@/lib/ratelimit", () => ({ checkRateLimit: async () => state.allowed, clientIp: async () => "1.2.3.4" }));
vi.mock("@/lib/auth/password", () => ({ hashPassword: async () => "hash", verifyAgainst: async () => state.passwordOk }));
vi.mock("@/lib/auth/session", () => ({
  setSessionCookie: vi.fn(),
  clearSessionCookie: vi.fn(),
  authSecret: () => new TextEncoder().encode("test-secret-test-secret-test-secret"),
}));
vi.mock("@/lib/data/workspace", () => ({ createWorkspaceForUser: vi.fn() }));
vi.mock("@/lib/data/team", () => ({ ACTIVE_WS_COOKIE: "fl_ws", seatUsage: vi.fn() }));
vi.mock("@/lib/stripe-seats", () => ({ syncSeatQuantity: vi.fn() }));
// Email is configured, so an unverified signup has to confirm by mail.
vi.mock("@/lib/email", () => ({ sendEmail: (...args: unknown[]) => state.sendEmail(...args), emailConfigured: true }));
vi.mock("@/lib/capture", () => ({ captureServerError: (...args: unknown[]) => state.captureServerError(...args) }));

import { loginAction, signupAction } from "@/lib/actions/auth";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};

beforeEach(() => {
  state.allowed = true;
  state.user = null;
  state.passwordOk = true;
  state.sendEmail = vi.fn().mockResolvedValue(undefined);
  state.captureServerError = vi.fn();
});

describe("loginAction failure reasons", () => {
  it("names a malformed form", async () => {
    expect(await loginAction({}, form({ email: "nope", password: "x" }))).toMatchObject({ reason: "invalid_input" });
  });

  it("names a rate limit", async () => {
    state.allowed = false;
    expect(await loginAction({}, form({ email: "a@example.com", password: "x" }))).toMatchObject({ reason: "rate_limited" });
  });

  it("names wrong credentials the same whether or not the account exists", async () => {
    const unknown = await loginAction({}, form({ email: "a@example.com", password: "x" }));
    state.user = { id: "usr_1", passwordHash: "h", emailVerified: true };
    state.passwordOk = false;
    const wrong = await loginAction({}, form({ email: "a@example.com", password: "x" }));
    expect(unknown.reason).toBe("invalid_credentials");
    expect(wrong.reason).toBe("invalid_credentials");
  });
});

describe("loginAction success", () => {
  it("redirects to the dashboard with a marker so the page can report `login`", async () => {
    state.user = { id: "usr_1", passwordHash: "h", emailVerified: true };
    await expect(loginAction({}, form({ email: "a@example.com", password: "x" }))).rejects.toMatchObject({
      url: expect.stringMatching(/^\/dashboard\?signed_in=[0-9a-z]+$/),
    });
  });

  it("keeps a safe `next` path and its query", async () => {
    state.user = { id: "usr_1", passwordHash: "h", emailVerified: true };
    await expect(
      loginAction({}, form({ email: "a@example.com", password: "x", next: "/dashboard/settings?a=1" })),
    ).rejects.toMatchObject({ url: expect.stringMatching(/^\/dashboard\/settings\?a=1&signed_in=[0-9a-z]+$/) });
  });
});

describe("signupAction failure reasons", () => {
  it("names a malformed form", async () => {
    expect(await signupAction({}, form({ email: "nope", password: "longenough" }))).toMatchObject({ reason: "invalid_input" });
  });

  it("names a rate limit", async () => {
    state.allowed = false;
    expect(await signupAction({}, form({ email: "a@example.com", password: "longenough" }))).toMatchObject({ reason: "rate_limited" });
  });

  it("names an email that already has an account", async () => {
    state.user = { id: "usr_1", passwordHash: "h", emailVerified: true };
    expect(await signupAction({}, form({ email: "a@example.com", password: "longenough" }))).toMatchObject({ reason: "email_taken" });
  });

  it("sends an unverified signup to confirm by email", async () => {
    await expect(signupAction({}, form({ email: "new@example.com", password: "longenough" }))).rejects.toMatchObject({
      url: "/check-email",
    });
    expect(state.sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: "new@example.com" }));
  });

  it("refuses the signup with a reason when the confirmation email cannot be sent, instead of leaving the form pending", async () => {
    const boom = new Error("mail provider 503");
    state.sendEmail = vi.fn().mockRejectedValue(boom);
    const result = await signupAction({}, form({ email: "new@example.com", password: "longenough" }));

    expect(result).toEqual({
      error: "We couldn't send your confirmation email. Please try again in a few minutes.",
      reason: "verification_email_failed",
    });
    expect(state.captureServerError).toHaveBeenCalledWith(boom, { scope: "signup-verification-email" });
  });
});
