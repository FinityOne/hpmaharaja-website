import { SITE_URL } from "@/lib/seo";

/**
 * The URLs the invitation system hands out.
 *
 * Kept in one module so there is a single answer to "what does the link look
 * like", and so the rule that the URL carries nothing but an opaque token is
 * enforceable by reading one file.
 */

export function inviteUrl(token: string): string {
  return `${SITE_URL}/marriage/invite/${token}`;
}

export function inviteBiodataUrl(token: string): string {
  return `${SITE_URL}/marriage/invite/${token}/biodata`;
}

/**
 * The connect form carries the token as a query parameter rather than a path
 * segment, because the page is also reachable without one — somebody who
 * found /marriage on their own should still be able to say hello.
 */
export function connectUrl(token?: string | null): string {
  return token
    ? `${SITE_URL}/marriage/connect?t=${encodeURIComponent(token)}`
    : `${SITE_URL}/marriage/connect`;
}

export function withdrawUrl(token: string): string {
  return `${SITE_URL}/marriage/connect/withdraw/${token}`;
}
