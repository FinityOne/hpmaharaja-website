import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";

/**
 * A small fixed-window rate limiter for the public forms.
 *
 * SCOPE AND HONESTY ABOUT IT
 * --------------------------
 * State lives in the process, so on Vercel each serverless instance counts
 * separately and a determined attacker spread across instances gets a higher
 * effective ceiling than the numbers below suggest. That is a real limitation,
 * and the right fix when it matters is Vercel KV or Upstash behind the same
 * `check()` signature.
 *
 * It is still worth having: it stops the ordinary cases — a stuck submit
 * button, a script pointed at the connect form, somebody walking tokens — at
 * close to zero cost and with no new dependency.
 *
 * WHAT IS KEYED
 * -------------
 * A salted SHA-256 of the client IP, truncated. The raw IP is never stored,
 * so this bucket is not a visitor log: it cannot be read back to say who
 * visited, only whether *some* client at *some* address has been noisy in the
 * last few minutes. Entries are evicted as soon as their window passes.
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/* Bounded so a flood of distinct keys cannot grow the map without limit. */
const MAX_BUCKETS = 10_000;

function sweep(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  if (buckets.size > MAX_BUCKETS) buckets.clear();
}

/**
 * The caller's IP, hashed. Falls back to a constant when no forwarding header
 * is present (local development), which means local requests share one bucket
 * — fine, since the limits are generous enough not to interfere.
 */
export async function clientKey(scope: string): Promise<string> {
  const headerList = await headers();
  const forwarded =
    headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headerList.get("x-real-ip") ??
    "local";

  const salt = process.env.ADMIN_SESSION_SECRET ?? "hpmaharaja";

  return `${scope}:${createHash("sha256")
    .update(`${salt}:${forwarded}`)
    .digest("hex")
    .slice(0, 32)}`;
}

export type RateLimitResult = { ok: boolean; retryAfterSeconds: number };

/**
 * Counts one hit against `key`. Returns ok:false once `limit` is exceeded
 * inside `windowSeconds`.
 */
export function check(key: string, limit: number, windowSeconds: number): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { ok: true, retryAfterSeconds: 0 };
  }

  existing.count += 1;

  if (existing.count > limit) {
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  return { ok: true, retryAfterSeconds: 0 };
}

/** The limits each surface uses, in one place so they can be read together. */
export const LIMITS = {
  /** Expressing interest. Low: nobody needs to do this five times. */
  connect: { limit: 5, windowSeconds: 60 * 60 },
  /** Opening invitation links. Generous for her, ruinous for a token walker. */
  inviteLookup: { limit: 60, windowSeconds: 60 * 10 },
  /** Admin sign-in attempts. */
  login: { limit: 10, windowSeconds: 60 * 15 },
  /** Withdrawing interest. */
  withdraw: { limit: 10, windowSeconds: 60 * 60 },
} as const;
