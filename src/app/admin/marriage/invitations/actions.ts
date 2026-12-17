"use server";

import { revalidatePath } from "next/cache";

import { assertAdmin } from "@/lib/admin-guard";
import { inviteUrl } from "@/lib/invitations/links";
import { getStore } from "@/lib/invitations/store";
import { generateToken, hashToken } from "@/lib/invitations/tokens";
import * as validate from "@/lib/invitations/validate";
import type { InvitationInput } from "@/lib/invitations/types";

/**
 * Everything Heran can do to an invitation.
 *
 * EVERY EXPORT HERE CALLS assertAdmin() FIRST.
 * -------------------------------------------
 * A "use server" export is a public HTTP endpoint whose identifier ships in
 * the client bundle. Middleware guards navigation to /admin; it does not guard
 * a POST straight at one of these. The authorization check belongs here, in
 * the function that does the work, and it is the first line of each one.
 *
 * THE RAW TOKEN
 * -------------
 * `createInvitation` is the only function that ever returns a raw token, and
 * it returns it exactly once — in the response to the call that created it.
 * The database only ever holds its hash, so a link that is lost cannot be
 * recovered; it has to be reissued, which is what `reissueLink` is for.
 */

const ADMIN_PATH = "/admin/marriage/invitations";

/** Reads the generator/editor form into an InvitationInput. */
function readForm(formData: FormData): {
  input: InvitationInput;
  error?: string;
} {
  const expiry = validate.expiryDate(formData.get("expiresAt"));

  return {
    error: expiry.error,
    input: {
      recipientFirstName: validate.text(formData.get("recipientFirstName"), 40),
      invitationType: validate.invitationType(formData.get("invitationType")),
      personalMessage: validate.multiline(formData.get("personalMessage"), 2000),
      introSource: validate.text(formData.get("introSource"), 80),
      referredBy: validate.text(formData.get("referredBy"), 80),
      internalNotes: validate.multiline(formData.get("internalNotes"), 2000),
      biodataAccess: validate.boolean(formData.get("biodataAccess")),
      expiresAt: expiry.value,
    },
  };
}

export type CreateState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "created"; url: string; id: string; name: string | null };

/**
 * Creates an invitation and hands back its link.
 *
 * The link is returned rather than redirected to, so the generator can show it
 * with a copy button on the same screen — which is what makes "generate an
 * invitation in under 30 seconds" true in practice rather than on paper.
 */
export async function createInvitation(
  _previous: CreateState,
  formData: FormData,
): Promise<CreateState> {
  await assertAdmin();

  const { input, error } = readForm(formData);
  if (error) return { status: "error", message: error };

  const token = generateToken();

  try {
    const store = await getStore();
    const invitation = await store.createInvitation(input, hashToken(token));
    revalidatePath(ADMIN_PATH);

    return {
      status: "created",
      url: inviteUrl(token),
      id: invitation.id,
      name: invitation.recipientFirstName,
    };
  } catch (caught) {
    console.error("[admin/invitations] create failed", caught);
    return {
      status: "error",
      message: "Could not save that invitation. Check the database configuration.",
    };
  }
}

export type EditState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "saved" };

export async function updateInvitation(
  _previous: EditState,
  formData: FormData,
): Promise<EditState> {
  await assertAdmin();

  const id = formData.get("id");
  if (typeof id !== "string" || !id) return { status: "error", message: "Missing invitation." };

  const { input, error } = readForm(formData);
  if (error) return { status: "error", message: error };

  try {
    const store = await getStore();
    await store.updateInvitation(id, input);
    revalidatePath(ADMIN_PATH);
    revalidatePath(`${ADMIN_PATH}/${id}`);
    return { status: "saved" };
  } catch (caught) {
    console.error("[admin/invitations] update failed", caught);
    return { status: "error", message: "Could not save those changes." };
  }
}

export async function revokeInvitation(id: string): Promise<void> {
  await assertAdmin();
  const store = await getStore();
  await store.revokeInvitation(id);
  revalidatePath(ADMIN_PATH);
  revalidatePath(`${ADMIN_PATH}/${id}`);
}

/**
 * Brings a revoked or expired invitation back, with a fresh expiry.
 *
 * The token is unchanged, so a link already sent starts working again — which
 * is the point: the usual reason to renew is that she got in touch a week
 * after it lapsed.
 */
export async function renewInvitation(id: string, days: number): Promise<void> {
  await assertAdmin();

  const span = Number.isFinite(days) ? Math.min(Math.max(Math.round(days), 1), 365) : 30;
  const expiresAt = new Date(Date.now() + span * 24 * 60 * 60 * 1000).toISOString();

  const store = await getStore();
  await store.renewInvitation(id, expiresAt);
  revalidatePath(ADMIN_PATH);
  revalidatePath(`${ADMIN_PATH}/${id}`);
}

/**
 * Issues a new token for an existing invitation, invalidating the old link.
 *
 * For when a link has been forwarded somewhere it should not have been, or
 * when it was never copied down in the first place.
 */
export async function reissueLink(id: string): Promise<{ url: string } | null> {
  await assertAdmin();

  const token = generateToken();
  const store = await getStore();
  const updated = await store.rotateInvitationToken(id, hashToken(token));
  if (!updated) return null;

  revalidatePath(ADMIN_PATH);
  revalidatePath(`${ADMIN_PATH}/${id}`);
  return { url: inviteUrl(token) };
}

/**
 * Heran's own note that he has sent the message.
 *
 * This is a manual tick, and that is the whole design. Nothing observes
 * whether the message was delivered or opened — there is no read receipt to
 * read and no pixel to fire. The system knows what Heran tells it.
 */
export async function markSent(id: string, sent: boolean): Promise<void> {
  await assertAdmin();
  const store = await getStore();
  await store.markInvitationSent(id, sent);
  revalidatePath(ADMIN_PATH);
  revalidatePath(`${ADMIN_PATH}/${id}`);
}

export async function saveDraft(id: string, draft: string): Promise<void> {
  await assertAdmin();
  const store = await getStore();
  await store.saveDraft(id, draft.slice(0, 4000) || null);
  revalidatePath(`${ADMIN_PATH}/${id}`);
}

/**
 * Deletes an invitation outright.
 *
 * Any response she sent survives it — the schema's `on delete set null` keeps
 * her message standing while the link it arrived through goes away. Deleting
 * an invitation is Heran tidying his own notes; it is not a way to erase
 * someone who wrote to him. Her own withdraw link is the thing that erases
 * her, and only she holds it.
 */
export async function deleteInvitation(id: string): Promise<void> {
  await assertAdmin();
  const store = await getStore();
  await store.deleteInvitation(id);
  revalidatePath(ADMIN_PATH);
}
