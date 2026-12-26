import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";

// The login form shows a resend control only for an unconfirmed account that has
// just been told so. The resend form must be a sibling of the login form (nested
// forms are invalid HTML), and it must not appear for any other result.

const state = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return { ...actual, useActionState: () => [state.current, () => undefined, false] };
});
// The resend control imports the server action module; the render test does not need it.
vi.mock("@/lib/actions/auth", () => ({ resendVerificationAction: vi.fn() }));

import { AuthForm } from "@/components/auth-form";

const render = (result: Record<string, unknown>) => {
  state.current = result;
  return renderToStaticMarkup(createElement(AuthForm, { mode: "login", action: vi.fn() }));
};

const formCount = (markup: string) => markup.split("<form").length - 1;

describe("AuthForm resend control after a login that needs confirmation", () => {
  it("offers a new link beside the login form, with the address filled in", () => {
    const markup = render({
      error: "Please confirm your email first. Check your inbox for the link.",
      needsVerification: true,
      reason: "email_unverified",
      email: "new.user@example.com",
    });
    expect(markup, "resend block").toContain('data-testid="login-resend"');
    expect(markup, "resend button").toContain("Resend confirmation email");
    expect(markup, "address posted to the resend action").toContain('value="new.user@example.com"');
    expect(formCount(markup), "login form and resend form, not nested").toBe(2);
    expect(markup.indexOf("</form>"), "resend block follows the login form").toBeLessThan(markup.indexOf('data-testid="login-resend"'));
  });

  it("shows no resend control for a plain error such as a wrong password", () => {
    const markup = render({ error: "Invalid email or password.", reason: "invalid_credentials" });
    expect(markup, "error text").toContain("Invalid email or password.");
    expect(markup, "no resend block").not.toContain('data-testid="login-resend"');
    expect(formCount(markup), "login form only").toBe(1);
  });

  it("shows no resend control when the result has no address to send to", () => {
    const markup = render({ error: "Please confirm your email first.", needsVerification: true, reason: "email_unverified" });
    expect(markup, "no resend block without an email").not.toContain('data-testid="login-resend"');
  });

  it("renders only the login form before any submission", () => {
    const markup = render({});
    expect(formCount(markup), "login form only").toBe(1);
    expect(markup).not.toContain("Resend confirmation email");
  });
});
