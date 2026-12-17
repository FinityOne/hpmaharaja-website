import "server-only";

import { getStore } from "./store";
import { hashToken, isWellFormedToken } from "./tokens";
import { invitationStatus, type Invitation, type InvitationStatus } from "./types";
import * as rateLimit from "@/lib/rate-limit";

/**
 * Server-side authorization for invitation links.
 *
 * Every public page that takes a token goes through `authorizeToken()`. The
 * pages themselves never look at the store, never compare dates and never
 * decide what counts as valid — which is how "expired and revoked invitations
 * cannot be accessed" stays true as pages are added.
 *
 * ENUMERATION
 * -----------
 * The caller gets back one of four statuses, but the landing page renders the
 * same page and the same words for three of them. A stranger walking tokens
 * learns only "this did not work" — never "this was a real invitation, but
 * revoked", which would confirm the token guessed was a real one.
 *
 * Lookups are rate limited per client before the store is touched, so walking
 * tokens is slow as well as uninformative.
 */

export type AuthorizeResult =
  | { ok: true; invitation: Invitation; token: string }
  | { ok: false; status: Exclude<InvitationStatus, "active">; retryAfterSeconds?: number };

export async function authorizeToken(raw: string): Promise<AuthorizeResult> {
  /* Shape first: a crawler hitting /marriage/invite/robots.txt costs nothing
     and never reaches the database or the rate limiter. */
  if (!isWellFormedToken(raw)) return { ok: false, status: "missing" };

  const key = await rateLimit.clientKey("invite");
  const limited = rateLimit.check(
    key,
    rateLimit.LIMITS.inviteLookup.limit,
    rateLimit.LIMITS.inviteLookup.windowSeconds,
  );
  if (!limited.ok) {
    return { ok: false, status: "missing", retryAfterSeconds: limited.retryAfterSeconds };
  }

  const store = await getStore();
  const invitation = await store.findInvitationByTokenHash(hashToken(raw));

  const status = invitationStatus(invitation);
  if (status !== "active") return { ok: false, status };

  /* invitationStatus() only returns "active" for a row that exists, but the
     compiler cannot see that through the call, so this narrows it. */
  if (!invitation) return { ok: false, status: "missing" };

  return { ok: true, invitation, token: raw };
}

/**
 * Authorization for the private biodata, which needs the invitation to be
 * live *and* to carry the permission.
 *
 * A link without biodata permission is answered exactly as a dead link is, so
 * that the page's existence does not advertise itself to someone who was not
 * given it.
 */
export async function authorizeBiodata(raw: string): Promise<AuthorizeResult> {
  const result = await authorizeToken(raw);
  if (!result.ok) return result;
  if (!result.invitation.biodataAccess) return { ok: false, status: "missing" };
  return result;
}
