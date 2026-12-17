import "server-only";

import type {
  ConnectionResponse,
  ConnectionResponseInput,
  Invitation,
  InvitationInput,
} from "./types";

/**
 * Persistence for the invitation system.
 *
 * WHY AN INTERFACE
 * ----------------
 * The rest of hpmaharaja.com is content-as-data with no database at all, and
 * this is the first feature that genuinely needs rows. Rather than wire the
 * pages straight to one vendor, everything goes through this interface and one
 * of two adapters is chosen at runtime:
 *
 *   - `store-postgrest.ts` — Supabase / any PostgREST, used whenever
 *     SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set. This is production.
 *   - `store-file.ts` — a JSON file under .data/, used when they are not.
 *     This is `npm run dev` on a laptop, so the feature can be built and
 *     demonstrated before anybody provisions a database.
 *
 * The file adapter is not a production store and says so loudly on boot: a
 * Vercel function's filesystem is read-only and per-instance, so writes there
 * would be lost. Set the two environment variables before deploying.
 */
export interface InvitationStore {
  createInvitation(input: InvitationInput, tokenHash: string): Promise<Invitation>;
  updateInvitation(id: string, patch: Partial<InvitationInput>): Promise<Invitation | null>;
  /** Looks an invitation up by the hash of the token in the URL. */
  findInvitationByTokenHash(tokenHash: string): Promise<Invitation | null>;
  findInvitationById(id: string): Promise<Invitation | null>;
  listInvitations(): Promise<Invitation[]>;
  revokeInvitation(id: string): Promise<Invitation | null>;
  /** Clears the revocation and pushes the expiry out to `expiresAt`. */
  renewInvitation(id: string, expiresAt: string | null): Promise<Invitation | null>;
  markInvitationSent(id: string, sent: boolean): Promise<Invitation | null>;
  saveDraft(id: string, draft: string | null): Promise<Invitation | null>;
  deleteInvitation(id: string): Promise<void>;
  /** Replaces the token on an existing invitation. Used by "reissue link". */
  rotateInvitationToken(id: string, tokenHash: string): Promise<Invitation | null>;

  createResponse(
    input: ConnectionResponseInput,
    withdrawTokenHash: string,
  ): Promise<ConnectionResponse>;
  listResponses(): Promise<ConnectionResponse[]>;
  findResponseByWithdrawTokenHash(hash: string): Promise<ConnectionResponse | null>;
  withdrawResponse(id: string): Promise<ConnectionResponse | null>;
}

let cached: InvitationStore | null = null;

/** True when a real database is configured. */
export function hasDatabase(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function getStore(): Promise<InvitationStore> {
  if (cached) return cached;

  if (hasDatabase()) {
    const { createPostgrestStore } = await import("./store-postgrest");
    cached = createPostgrestStore(
      process.env.SUPABASE_URL as string,
      process.env.SUPABASE_SERVICE_ROLE_KEY as string,
    );
    return cached;
  }

  if (process.env.NODE_ENV === "production") {
    /* Deployed without a database. Say so once, clearly, rather than
       accepting writes into a filesystem that will throw them away. */
    console.warn(
      "[marriage/invitations] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set. " +
        "Falling back to the local file store, which does NOT persist on Vercel. " +
        "Apply supabase/migrations and set both variables.",
    );
  }

  const { createFileStore } = await import("./store-file");
  cached = createFileStore();
  return cached;
}

/** Test seam: forces the next getStore() to rebuild. */
export function resetStore(): void {
  cached = null;
}
