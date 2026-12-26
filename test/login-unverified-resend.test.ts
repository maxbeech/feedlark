// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

// Covers the login side of the email-confirmation dead end: an unconfirmed account
// that logs in with the right password must get the email back, so the form can
// offer a new confirmation link. A wrong password must not reveal the account.

vi.mock("server-only", () => ({}));

const state = vi.hoisted(() => ({
  allowed: true,
  user: null as { id: string; passwordHash: string; emailVerified: boolean } | null,
  passwordOk: true,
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
// Email is configured, so an unverified account has to confirm by mail.
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn().mockResolvedValue(undefined), emailConfigured: true }));
vi.mock("@/lib/capture", () => ({ captureServerError: vi.fn() }));

import { loginAction } from "@/lib/actions/auth";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};

beforeEach(() => {
  state.allowed = true;
  state.user = null;
  state.passwordOk = true;
});

describe("loginAction for an unconfirmed account", () => {
  it("returns the lower-cased email with the right password, so the form can resend the link", async () => {
    state.user = { id: "u1", passwordHash: "hash", emailVerified: false };
    const result = await loginAction({}, form({ email: "New.User@Example.com", password: "correct horse" }));
    expect(result, "unconfirmed account, right password").toEqual({
      error: "Please confirm your email first. Check your inbox for the link.",
      needsVerification: true,
      reason: "email_unverified",
      email: "new.user@example.com",
    });
  });

  it("does not return an email for a wrong password, so the account is not revealed", async () => {
    state.user = { id: "u1", passwordHash: "hash", emailVerified: false };
    state.passwordOk = false;
    const result = await loginAction({}, form({ email: "new.user@example.com", password: "wrong" }));
    expect(result, "wrong password on an unconfirmed account").toEqual({
      error: "Invalid email or password.",
      reason: "invalid_credentials",
    });
    expect(result).not.toHaveProperty("email");
  });

  it("logs a confirmed account in rather than asking for confirmation", async () => {
    state.user = { id: "u1", passwordHash: "hash", emailVerified: true };
    await expect(loginAction({}, form({ email: "new.user@example.com", password: "correct horse" }))).rejects.toThrow(
      "NEXT_REDIRECT",
    );
  });
});
