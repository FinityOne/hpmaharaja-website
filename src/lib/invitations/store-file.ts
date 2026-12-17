import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  invitationPatchColumns,
  toInvitation,
  toResponse,
  type InvitationRow,
  type ResponseRow,
} from "./rows";
import type { InvitationStore } from "./store";
import type { ConnectionResponseInput, Invitation, InvitationInput } from "./types";

/**
 * The development store: one JSON file under .data/.
 *
 * This exists so the feature is runnable, demonstrable and reviewable before
 * anybody provisions a database — `npm run dev` works out of the box with no
 * environment variables at all.
 *
 * It is NOT a production store. On Vercel the filesystem is read-only outside
 * /tmp and every instance gets its own, so writes would either throw or vanish.
 * `store.ts` warns on boot if it is reached in production.
 *
 * Writes serialise through `queue` and land via write-to-temp-then-rename, so
 * two concurrent server actions cannot interleave and leave a half-written
 * file on disk.
 */

type Shape = { invitations: InvitationRow[]; responses: ResponseRow[] };

const EMPTY: Shape = { invitations: [], responses: [] };

export function createFileStore(
  file = path.join(process.cwd(), ".data", "marriage-invitations.json"),
): InvitationStore {
  let queue: Promise<unknown> = Promise.resolve();

  async function read(): Promise<Shape> {
    try {
      const raw = await readFile(file, "utf8");
      const parsed = JSON.parse(raw) as Partial<Shape>;
      return {
        invitations: parsed.invitations ?? [],
        responses: parsed.responses ?? [],
      };
    } catch {
      /* Missing or unreadable file is simply an empty store — the first write
         creates it. */
      return { ...EMPTY };
    }
  }

  async function write(data: Shape): Promise<void> {
    await mkdir(path.dirname(file), { recursive: true });
    const temp = `${file}.${process.pid}.tmp`;
    await writeFile(temp, JSON.stringify(data, null, 2), "utf8");
    await rename(temp, file);
  }

  /** Runs `fn` with exclusive access to the file. */
  function transaction<T>(fn: (data: Shape) => T | Promise<T>): Promise<T> {
    const run = queue.then(async () => {
      const data = await read();
      const result = await fn(data);
      await write(data);
      return result;
    });
    /* Keep the chain alive even if this call rejects, so one failed write
       does not wedge every later one. */
    queue = run.catch(() => undefined);
    return run;
  }

  function patch(
    data: Shape,
    id: string,
    columns: Record<string, unknown>,
  ): Invitation | null {
    const row = data.invitations.find((candidate) => candidate.id === id);
    if (!row) return null;
    Object.assign(row, columns, { updated_at: new Date().toISOString() });
    return toInvitation(row);
  }

  return {
    async createInvitation(input: InvitationInput, tokenHash: string) {
      return transaction((data) => {
        const now = new Date().toISOString();
        const row: InvitationRow = {
          id: randomUUID(),
          token_hash: tokenHash,
          recipient_first_name: input.recipientFirstName ?? null,
          invitation_type: input.invitationType,
          personal_message: input.personalMessage ?? null,
          intro_source: input.introSource ?? null,
          referred_by: input.referredBy ?? null,
          internal_notes: input.internalNotes ?? null,
          biodata_access: input.biodataAccess ?? false,
          expires_at: input.expiresAt ?? null,
          revoked_at: null,
          marked_sent_at: null,
          saved_draft: null,
          created_at: now,
          updated_at: now,
        };
        data.invitations.unshift(row);
        return toInvitation(row);
      });
    },

    async updateInvitation(id, input) {
      return transaction((data) => patch(data, id, invitationPatchColumns(input)));
    },

    async findInvitationByTokenHash(tokenHash) {
      const data = await read();
      const row = data.invitations.find((candidate) => candidate.token_hash === tokenHash);
      return row ? toInvitation(row) : null;
    },

    async findInvitationById(id) {
      const data = await read();
      const row = data.invitations.find((candidate) => candidate.id === id);
      return row ? toInvitation(row) : null;
    },

    async listInvitations() {
      const data = await read();
      return [...data.invitations]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(toInvitation);
    },

    async revokeInvitation(id) {
      return transaction((data) => patch(data, id, { revoked_at: new Date().toISOString() }));
    },

    async renewInvitation(id, expiresAt) {
      return transaction((data) =>
        patch(data, id, { revoked_at: null, expires_at: expiresAt }),
      );
    },

    async markInvitationSent(id, sent) {
      return transaction((data) =>
        patch(data, id, { marked_sent_at: sent ? new Date().toISOString() : null }),
      );
    },

    async saveDraft(id, draft) {
      return transaction((data) => patch(data, id, { saved_draft: draft }));
    },

    async rotateInvitationToken(id, tokenHash) {
      return transaction((data) => patch(data, id, { token_hash: tokenHash }));
    },

    async deleteInvitation(id) {
      await transaction((data) => {
        data.invitations = data.invitations.filter((row) => row.id !== id);
        /* Responses outlive the invitation they came from, the way the
           Postgres `on delete set null` leaves them standing: she wrote to
           him, and deleting the link should not delete her message. */
        for (const row of data.responses) {
          if (row.invitation_id === id) row.invitation_id = null;
        }
      });
    },

    async createResponse(input: ConnectionResponseInput, withdrawTokenHash: string) {
      return transaction((data) => {
        const now = new Date().toISOString();
        const row: ResponseRow = {
          id: randomUUID(),
          invitation_id: input.invitationId,
          withdraw_token_hash: withdrawTokenHash,
          first_name: input.firstName,
          contact_method: input.contactMethod,
          contact_value: input.contactValue,
          general_location: input.generalLocation ?? null,
          introduction: input.introduction ?? null,
          preferred_time: input.preferredTime ?? null,
          consented_at: now,
          withdrawn_at: null,
          created_at: now,
        };
        data.responses.unshift(row);
        return toResponse(row);
      });
    },

    async listResponses() {
      const data = await read();
      return [...data.responses]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(toResponse);
    },

    async findResponseByWithdrawTokenHash(hash) {
      const data = await read();
      const row = data.responses.find(
        (candidate) => candidate.withdraw_token_hash === hash,
      );
      return row ? toResponse(row) : null;
    },

    async withdrawResponse(id) {
      return transaction((data) => {
        const row = data.responses.find((candidate) => candidate.id === id);
        if (!row) return null;
        row.withdrawn_at = new Date().toISOString();
        return toResponse(row);
      });
    },
  };
}
