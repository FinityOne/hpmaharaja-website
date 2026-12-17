import "server-only";

import {
  invitationPatchColumns,
  toInvitation,
  toResponse,
  type InvitationRow,
  type ResponseRow,
} from "./rows";
import type { InvitationStore } from "./store";
import type {
  ConnectionResponse,
  ConnectionResponseInput,
  Invitation,
  InvitationInput,
} from "./types";

/**
 * The production store: Supabase (or any PostgREST) over plain `fetch`.
 *
 * WHY NOT supabase-js
 * -------------------
 * Every call this feature makes is a single-table read or write, which is one
 * HTTP request against PostgREST. Pulling in the client library to build those
 * URLs would add a dependency to a site that currently has four, for no
 * capability it needs — no realtime, no auth, no storage.
 *
 * SECURITY
 * --------
 * This module authenticates with the SERVICE ROLE key, which bypasses row
 * level security. It is `server-only` and must never be imported into a client
 * component; the key must never be given a NEXT_PUBLIC_ prefix. The tables
 * have RLS on with no policies precisely so that this key is the only way in.
 */
export function createPostgrestStore(url: string, serviceRoleKey: string): InvitationStore {
  const base = `${url.replace(/\/$/, "")}/rest/v1`;

  async function request<T>(path: string, init: RequestInit & { prefer?: string } = {}) {
    const { prefer, ...rest } = init;

    const response = await fetch(`${base}${path}`, {
      ...rest,
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
        ...(prefer ? { Prefer: prefer } : {}),
        ...rest.headers,
      },
      /* These rows change under the user's hands; a cached invitation list
         would show a revoked link as live. */
      cache: "no-store",
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`PostgREST ${response.status} on ${path}: ${body.slice(0, 300)}`);
    }

    if (response.status === 204) return null as T;
    return (await response.json()) as T;
  }

  const invitations = "/marriage_invitations";
  const responses = "/marriage_connection_responses";

  /** PostgREST returns an array for every select; this takes the head. */
  function first<T>(rows: T[] | null): T | null {
    return rows && rows.length > 0 ? rows[0] : null;
  }

  async function patchInvitation(
    id: string,
    columns: Record<string, unknown>,
  ): Promise<Invitation | null> {
    const rows = await request<InvitationRow[]>(
      `${invitations}?id=eq.${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ ...columns, updated_at: new Date().toISOString() }),
        prefer: "return=representation",
      },
    );
    const row = first(rows);
    return row ? toInvitation(row) : null;
  }

  return {
    async createInvitation(input: InvitationInput, tokenHash: string): Promise<Invitation> {
      const rows = await request<InvitationRow[]>(invitations, {
        method: "POST",
        body: JSON.stringify({
          ...invitationPatchColumns(input),
          invitation_type: input.invitationType,
          biodata_access: input.biodataAccess ?? false,
          token_hash: tokenHash,
        }),
        prefer: "return=representation",
      });
      const row = first(rows);
      if (!row) throw new Error("Invitation insert returned no row");
      return toInvitation(row);
    },

    async updateInvitation(id, patch) {
      return patchInvitation(id, invitationPatchColumns(patch));
    },

    async findInvitationByTokenHash(tokenHash) {
      const rows = await request<InvitationRow[]>(
        `${invitations}?token_hash=eq.${encodeURIComponent(tokenHash)}&limit=1`,
      );
      const row = first(rows);
      return row ? toInvitation(row) : null;
    },

    async findInvitationById(id) {
      const rows = await request<InvitationRow[]>(
        `${invitations}?id=eq.${encodeURIComponent(id)}&limit=1`,
      );
      const row = first(rows);
      return row ? toInvitation(row) : null;
    },

    async listInvitations() {
      const rows = await request<InvitationRow[]>(`${invitations}?order=created_at.desc`);
      return (rows ?? []).map(toInvitation);
    },

    async revokeInvitation(id) {
      return patchInvitation(id, { revoked_at: new Date().toISOString() });
    },

    async renewInvitation(id, expiresAt) {
      return patchInvitation(id, { revoked_at: null, expires_at: expiresAt });
    },

    async markInvitationSent(id, sent) {
      return patchInvitation(id, { marked_sent_at: sent ? new Date().toISOString() : null });
    },

    async saveDraft(id, draft) {
      return patchInvitation(id, { saved_draft: draft });
    },

    async rotateInvitationToken(id, tokenHash) {
      return patchInvitation(id, { token_hash: tokenHash });
    },

    async deleteInvitation(id) {
      await request<null>(`${invitations}?id=eq.${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    },

    async createResponse(
      input: ConnectionResponseInput,
      withdrawTokenHash: string,
    ): Promise<ConnectionResponse> {
      const rows = await request<ResponseRow[]>(responses, {
        method: "POST",
        body: JSON.stringify({
          invitation_id: input.invitationId,
          withdraw_token_hash: withdrawTokenHash,
          first_name: input.firstName,
          contact_method: input.contactMethod,
          contact_value: input.contactValue,
          general_location: input.generalLocation ?? null,
          introduction: input.introduction ?? null,
          preferred_time: input.preferredTime ?? null,
          consented_at: new Date().toISOString(),
        }),
        prefer: "return=representation",
      });
      const row = first(rows);
      if (!row) throw new Error("Response insert returned no row");
      return toResponse(row);
    },

    async listResponses() {
      const rows = await request<ResponseRow[]>(`${responses}?order=created_at.desc`);
      return (rows ?? []).map(toResponse);
    },

    async findResponseByWithdrawTokenHash(hash) {
      const rows = await request<ResponseRow[]>(
        `${responses}?withdraw_token_hash=eq.${encodeURIComponent(hash)}&limit=1`,
      );
      const row = first(rows);
      return row ? toResponse(row) : null;
    },

    async withdrawResponse(id) {
      const rows = await request<ResponseRow[]>(
        `${responses}?id=eq.${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ withdrawn_at: new Date().toISOString() }),
          prefer: "return=representation",
        },
      );
      const row = first(rows);
      return row ? toResponse(row) : null;
    },
  };
}
