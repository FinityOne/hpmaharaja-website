import {
  CONTACT_METHOD_IDS,
  INVITATION_TYPE_IDS,
  MESSAGE_LENGTH_IDS,
  TONE_IDS,
  type ContactMethod,
  type InvitationType,
  type MessageLength,
  type Tone,
} from "./types";

/**
 * Input validation for every form in the invitation system.
 *
 * Two rules run through all of it:
 *
 *   1. Everything arriving from a form is a string of unknown length and
 *      unknown content. It gets trimmed, length-capped and — for anything
 *      from a fixed list — checked against that list rather than trusted.
 *      React escapes markup on render, so the job here is bounding size and
 *      shape, not stripping tags.
 *
 *   2. Nothing is required that does not have to be. The connection form asks
 *      for a first name, a way to reach her and her consent. Everything else
 *      is optional, because each required box is a reason to close the tab,
 *      and because asking a stranger for more than is needed to reply is the
 *      wrong way to start.
 */

/** Trim, collapse whitespace, cap length. Empty string becomes null. */
export function text(value: FormDataEntryValue | null, max: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/\s+/g, " ").trim().slice(0, max);
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Same, but newlines survive — for the message and introduction boxes, where
 * paragraphs are the point. Runs of three or more blank lines collapse to one.
 */
export function multiline(value: FormDataEntryValue | null, max: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
  return cleaned.length > 0 ? cleaned : null;
}

export function boolean(value: FormDataEntryValue | null): boolean {
  return value === "on" || value === "true" || value === "1";
}

function oneOf<T extends string>(
  value: FormDataEntryValue | null,
  allowed: T[],
  fallback: T,
): T {
  return typeof value === "string" && (allowed as string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function invitationType(value: FormDataEntryValue | null): InvitationType {
  return oneOf(value, INVITATION_TYPE_IDS, "general");
}

export function tone(value: FormDataEntryValue | null): Tone {
  return oneOf(value, TONE_IDS, "warm");
}

export function messageLength(value: FormDataEntryValue | null): MessageLength {
  return oneOf(value, MESSAGE_LENGTH_IDS, "medium");
}

/** Returns null for an unrecognised method, so the caller can reject. */
export function contactMethod(value: FormDataEntryValue | null): ContactMethod | null {
  if (typeof value !== "string") return null;
  return (CONTACT_METHOD_IDS as string[]).includes(value) ? (value as ContactMethod) : null;
}

/**
 * A `<input type="date">` value as an ISO instant at end of day UTC, or null.
 *
 * End of day rather than midnight because "expires 3 March" should mean the
 * link still works on 3 March. A date in the past is rejected outright rather
 * than silently creating a dead invitation.
 */
export function expiryDate(
  value: FormDataEntryValue | null,
  now: Date = new Date(),
): { value: string | null; error?: string } {
  if (typeof value !== "string" || value.trim() === "") return { value: null };

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return { value: null, error: "That date is not valid." };

  const instant = new Date(`${value}T23:59:59.999Z`);
  if (Number.isNaN(instant.getTime())) return { value: null, error: "That date is not valid." };

  if (instant.getTime() <= now.getTime()) {
    return { value: null, error: "Pick an expiry date in the future." };
  }

  return { value: instant.toISOString() };
}

/**
 * Checks that a contact value is plausible for the method she chose.
 *
 * Deliberately loose. The point is to catch a typo before Heran tries to
 * reply to it, not to adjudicate what a phone number may look like in every
 * country — a validator strict enough to be interesting is strict enough to
 * reject somebody's real number.
 */
export function contactValue(
  method: ContactMethod,
  raw: string | null,
): { value: string | null; error?: string } {
  if (!raw) return { value: null, error: "Add the best way to reach you." };

  const value = raw.slice(0, 120);

  if (method === "email") {
    /* One @, something either side, a dot in the domain. */
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      return { value: null, error: "That email address does not look right." };
    }
    return { value };
  }

  if (method === "instagram") {
    const handle = value.replace(/^@+/, "");
    if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
      return { value: null, error: "That Instagram handle does not look right." };
    }
    return { value: `@${handle}` };
  }

  /* phone, text, whatsapp */
  const digits = value.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) {
    return { value: null, error: "That phone number does not look right." };
  }
  return { value };
}

/**
 * First name on the connection form.
 *
 * Title-cased before it is stored, for the same reason sanitizeGuestName() in
 * src/lib/marriage.ts does it: she is typing on a phone, where "priya" and
 * "PRIYA" are both perfectly ordinary, and the name comes straight back at her
 * on the confirmation screen and sits in Heran's list afterwards. Hyphenated
 * and apostrophed names keep their internal capitals — Mary-Jane, O'Neill.
 */
export function firstName(raw: string | null): { value: string | null; error?: string } {
  if (!raw) return { value: null, error: "Add your first name." };

  /* Letters, combining marks, spaces, hyphens, apostrophes — the same set
     sanitizeGuestName() allows, so Devanagari and Gujarati names keep their
     matras instead of losing them to an over-eager filter. */
  const cleaned = raw
    .replace(/[^\p{L}\p{M}\s'’-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);

  if (cleaned.replace(/[^\p{L}]/gu, "").length < 2) {
    return { value: null, error: "Add your first name." };
  }

  const titled = cleaned
    .split(" ")
    .map((word) =>
      word
        .split(/([-'’])/)
        .map((part) =>
          /[-'’]/.test(part)
            ? part
            : part.charAt(0).toLocaleUpperCase() + part.slice(1).toLocaleLowerCase(),
        )
        .join(""),
    )
    .join(" ");

  return { value: titled };
}
