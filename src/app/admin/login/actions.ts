"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  SESSION_COOKIE,
  createSessionValue,
  isAdminConfigured,
  sessionCookieOptions,
  verifyPassword,
} from "@/lib/admin-auth";
import * as rateLimit from "@/lib/rate-limit";

export type LoginState = { status: "idle" } | { status: "error"; message: string };

/**
 * Signing in.
 *
 * Rate limited, because a passphrase is the only thing between a stranger and
 * Heran's private notes, and PBKDF2 alone only makes each guess expensive
 * rather than making guessing impossible.
 *
 * Every failure returns the same sentence. Not configured, wrong passphrase,
 * empty passphrase — one message, so nothing about why it failed comes back.
 */
export async function signIn(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const failure: LoginState = { status: "error", message: "That passphrase is not right." };

  const key = await rateLimit.clientKey("login");
  const limited = rateLimit.check(
    key,
    rateLimit.LIMITS.login.limit,
    rateLimit.LIMITS.login.windowSeconds,
  );
  if (!limited.ok) {
    return {
      status: "error",
      message: `Too many attempts. Try again in ${Math.ceil(limited.retryAfterSeconds / 60)} minutes.`,
    };
  }

  if (!isAdminConfigured()) return failure;

  const password = formData.get("password");
  if (typeof password !== "string" || password.length === 0) return failure;

  if (!(await verifyPassword(password))) return failure;

  const session = await createSessionValue();
  const store = await cookies();
  store.set(SESSION_COOKIE, session.value, {
    ...sessionCookieOptions(),
    maxAge: session.maxAge,
  });

  /* `next` comes from the URL, so it is treated as hostile: only a path on
     this site is accepted, and "//evil.example" — which a browser reads as a
     protocol-relative URL — is rejected along with everything else that is
     not a single leading slash followed by a path character. */
  const next = formData.get("next");
  const destination =
    typeof next === "string" && /^\/(?!\/)[A-Za-z0-9/_-]*$/.test(next)
      ? next
      : "/admin/marriage/invitations";

  redirect(destination);
}

export async function signOut(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
  redirect("/admin/login");
}
