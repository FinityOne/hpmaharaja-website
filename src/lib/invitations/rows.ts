import "server-only";

import type {
  ConnectionResponse,
  ContactMethod,
  Invitation,
  InvitationInput,
  InvitationType,
} from "./types";

/**
 * Translation between snake_case database rows and the camelCase domain
 * objects. Shared by both store adapters so the file store and the Postgres
 * store are guaranteed to agree on shape — the local adapter is only useful as
 * a stand-in if it behaves identically.
 */

export type InvitationRow = {
  id: string;
  token_hash: string;
  recipient_first_name: string | null;
  invitation_type: string;
  personal_message: string | null;
  intro_source: string | null;
  referred_by: string | null;
  internal_notes: string | null;
  biodata_access: boolean;
  expires_at: string | null;
  revoked_at: string | null;
  marked_sent_at: string | null;
  saved_draft: string | null;
  created_at: string;
  updated_at: string;
};

export type ResponseRow = {
  id: string;
  invitation_id: string | null;
  withdraw_token_hash: string;
  first_name: string;
  contact_method: string;
  contact_value: string;
  general_location: string | null;
  introduction: string | null;
  preferred_time: string | null;
  consented_at: string;
  withdrawn_at: string | null;
  created_at: string;
};

export function toInvitation(row: InvitationRow): Invitation {
  return {
    id: row.id,
    tokenHash: row.token_hash,
    recipientFirstName: row.recipient_first_name,
    invitationType: row.invitation_type as InvitationType,
    personalMessage: row.personal_message,
    introSource: row.intro_source,
    referredBy: row.referred_by,
    internalNotes: row.internal_notes,
    biodataAccess: row.biodata_access,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    markedSentAt: row.marked_sent_at,
    savedDraft: row.saved_draft,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toResponse(row: ResponseRow): ConnectionResponse {
  return {
    id: row.id,
    invitationId: row.invitation_id,
    withdrawTokenHash: row.withdraw_token_hash,
    firstName: row.first_name,
    contactMethod: row.contact_method as ContactMethod,
    contactValue: row.contact_value,
    generalLocation: row.general_location,
    introduction: row.introduction,
    preferredTime: row.preferred_time,
    consentedAt: row.consented_at,
    withdrawnAt: row.withdrawn_at,
    createdAt: row.created_at,
  };
}

/**
 * The writable columns of an invitation, from a (possibly partial) input.
 *
 * Only keys actually present on `patch` are emitted, so an update that sets
 * one field cannot blank the other seven by omission.
 */
export function invitationPatchColumns(
  patch: Partial<InvitationInput>,
): Record<string, unknown> {
  const columns: Record<string, unknown> = {};
  const map: Record<keyof InvitationInput, string> = {
    recipientFirstName: "recipient_first_name",
    invitationType: "invitation_type",
    personalMessage: "personal_message",
    introSource: "intro_source",
    referredBy: "referred_by",
    internalNotes: "internal_notes",
    biodataAccess: "biodata_access",
    expiresAt: "expires_at",
  };

  for (const [key, column] of Object.entries(map) as [keyof InvitationInput, string][]) {
    if (key in patch) columns[column] = patch[key] ?? null;
  }

  return columns;
}
