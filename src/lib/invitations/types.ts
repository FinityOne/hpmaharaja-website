/**
 * The invitation domain.
 *
 * EDITING NOTE
 * ------------
 * The labels in INVITATION_TYPES, INTRO_SOURCES and TONES are what Heran sees
 * in the admin forms and what the message composer reads back. Adding one is a
 * matter of adding a row here; the forms and the list page render from these
 * arrays and need no changes. The `id` is stored in the database, so rename a
 * label freely but never an id.
 */

/* --------------------------------------------------------------- invitation */

export const INVITATION_TYPES = [
  { id: "instagram", label: "Instagram introduction", platform: "Instagram" },
  { id: "facebook", label: "Facebook introduction", platform: "Facebook" },
  { id: "matrimonial", label: "Matrimonial introduction", platform: "a matrimonial site" },
  { id: "mutual_friend", label: "Mutual friend referral", platform: "a mutual friend" },
  { id: "family", label: "Family referral", platform: "family" },
  { id: "general", label: "General introduction", platform: "a message" },
] as const;

export type InvitationType = (typeof INVITATION_TYPES)[number]["id"];

export const INVITATION_TYPE_IDS = INVITATION_TYPES.map((t) => t.id) as InvitationType[];

export function invitationTypeLabel(id: string): string {
  return INVITATION_TYPES.find((t) => t.id === id)?.label ?? "Introduction";
}

/**
 * Where the introduction came from. Free text is allowed too — this is the
 * quick-pick list, not a constraint, because half of these arrive by a route
 * nobody has a word for yet.
 */
export const INTRO_SOURCES = [
  "Instagram",
  "Facebook",
  "Matrimonial site",
  "Mutual friend",
  "Family",
  "Community event",
  "Temple / satsang",
  "Other",
] as const;

/** A row as the application uses it. Dates are ISO strings end to end. */
export type Invitation = {
  id: string;
  /** Present only in the moment an invitation is created — never stored. */
  token?: string;
  tokenHash: string;
  recipientFirstName: string | null;
  invitationType: InvitationType;
  personalMessage: string | null;
  introSource: string | null;
  referredBy: string | null;
  internalNotes: string | null;
  biodataAccess: boolean;
  expiresAt: string | null;
  revokedAt: string | null;
  markedSentAt: string | null;
  savedDraft: string | null;
  createdAt: string;
  updatedAt: string;
};

/** The fields Heran fills in. Everything optional but the type. */
export type InvitationInput = {
  recipientFirstName?: string | null;
  invitationType: InvitationType;
  personalMessage?: string | null;
  introSource?: string | null;
  referredBy?: string | null;
  internalNotes?: string | null;
  biodataAccess?: boolean;
  expiresAt?: string | null;
};

/**
 * Why a token did not open a page. The landing page deliberately shows the
 * same gentle wording for `missing`, `expired` and `revoked` so that nobody
 * can tell a wrong guess apart from a real-but-dead link.
 */
export type InvitationStatus = "active" | "expired" | "revoked" | "missing";

export function invitationStatus(
  invitation: Pick<Invitation, "expiresAt" | "revokedAt"> | null,
  now: Date = new Date(),
): InvitationStatus {
  if (!invitation) return "missing";
  if (invitation.revokedAt) return "revoked";
  if (invitation.expiresAt && new Date(invitation.expiresAt).getTime() <= now.getTime()) {
    return "expired";
  }
  return "active";
}

/** The label the admin list shows in place of a name. */
export function recipientLabel(invitation: Invitation): string {
  if (invitation.recipientFirstName) return invitation.recipientFirstName;
  if (invitation.referredBy) return `Via ${invitation.referredBy}`;
  return invitationTypeLabel(invitation.invitationType);
}

/* ---------------------------------------------------------------- response */

export const CONTACT_METHODS = [
  { id: "phone", label: "Phone call", hint: "Phone number" },
  { id: "text", label: "Text message", hint: "Phone number" },
  { id: "whatsapp", label: "WhatsApp", hint: "WhatsApp number" },
  { id: "email", label: "Email", hint: "Email address" },
  { id: "instagram", label: "Instagram", hint: "Instagram handle" },
] as const;

export type ContactMethod = (typeof CONTACT_METHODS)[number]["id"];

export const CONTACT_METHOD_IDS = CONTACT_METHODS.map((m) => m.id) as ContactMethod[];

export function contactMethodLabel(id: string): string {
  return CONTACT_METHODS.find((m) => m.id === id)?.label ?? id;
}

export type ConnectionResponse = {
  id: string;
  invitationId: string | null;
  withdrawTokenHash: string;
  firstName: string;
  contactMethod: ContactMethod;
  contactValue: string;
  generalLocation: string | null;
  introduction: string | null;
  preferredTime: string | null;
  consentedAt: string;
  withdrawnAt: string | null;
  createdAt: string;
};

export type ConnectionResponseInput = {
  invitationId: string | null;
  firstName: string;
  contactMethod: ContactMethod;
  contactValue: string;
  generalLocation?: string | null;
  introduction?: string | null;
  preferredTime?: string | null;
};

/* ------------------------------------------------------------------ tones */

export const TONES = [
  { id: "warm", label: "Warm and casual" },
  { id: "confident", label: "Confident and direct" },
  { id: "traditional", label: "Traditional and respectful" },
  { id: "family", label: "Family-oriented" },
  { id: "light", label: "Light and conversational" },
] as const;

export type Tone = (typeof TONES)[number]["id"];

export const TONE_IDS = TONES.map((t) => t.id) as Tone[];

export const MESSAGE_LENGTHS = [
  { id: "short", label: "Short", hint: "A line or two — best for a DM." },
  { id: "medium", label: "Medium", hint: "A short paragraph." },
  { id: "long", label: "Long", hint: "A proper note — best for family or email." },
] as const;

export type MessageLength = (typeof MESSAGE_LENGTHS)[number]["id"];

export const MESSAGE_LENGTH_IDS = MESSAGE_LENGTHS.map((l) => l.id) as MessageLength[];
