"use server";

import { authorizeToken } from "@/lib/invitations/access";
import { withdrawUrl } from "@/lib/invitations/links";
import { getStore } from "@/lib/invitations/store";
import { generateToken, hashToken } from "@/lib/invitations/tokens";
import * as validate from "@/lib/invitations/validate";
import { notifyConnectionRequest } from "@/lib/notify";
import * as rateLimit from "@/lib/rate-limit";

/**
 * Receiving a connection request.
 *
 * This is the one place on the site where a stranger's details are written
 * down, so the order of operations is deliberate:
 *
 *   1. Rate limit, before anything is parsed or stored.
 *   2. Validate every field, rejecting with a message she can act on.
 *   3. Require consent explicitly — the form will not submit without it, and
 *      the timestamp is recorded so it is auditable rather than assumed.
 *   4. Authorize the invitation token if one came along, but do not require
 *      it: someone who found /marriage on their own should still be able to
 *      say hello, and a woman whose invitation expired between reading and
 *      replying should not lose what she wrote.
 *   5. Store, then notify. A notification failure never fails her submission —
 *      her details are already safe and already visible to Heran.
 */

export type ConnectState =
  | { status: "idle" }
  | { status: "error"; message: string; field?: string }
  | { status: "done"; firstName: string; withdrawUrl: string };

export async function submitConnection(
  _previous: ConnectState,
  formData: FormData,
): Promise<ConnectState> {
  const key = await rateLimit.clientKey("connect");
  const limited = rateLimit.check(
    key,
    rateLimit.LIMITS.connect.limit,
    rateLimit.LIMITS.connect.windowSeconds,
  );

  if (!limited.ok) {
    return {
      status: "error",
      message:
        "That's come through a few times already. Give it a few minutes, or just text me instead.",
    };
  }

  /* A honeypot: a field positioned off-screen and hidden from assistive
     technology, which a person never sees and a naive bot fills in. Answered
     as though it succeeded, so the bot has nothing to learn and nothing to
     retry — nothing is stored and nobody is notified. */
  if (validate.text(formData.get("website"), 80)) {
    return {
      status: "done",
      firstName: "there",
      withdrawUrl: withdrawUrl("not-a-real-token"),
    };
  }

  const name = validate.firstName(validate.text(formData.get("firstName"), 40));
  if (!name.value) {
    return { status: "error", message: name.error ?? "Add your first name.", field: "firstName" };
  }

  const method = validate.contactMethod(formData.get("contactMethod"));
  if (!method) {
    return {
      status: "error",
      message: "Pick how you'd like to be reached.",
      field: "contactMethod",
    };
  }

  const contact = validate.contactValue(method, validate.text(formData.get("contactValue"), 120));
  if (!contact.value) {
    return {
      status: "error",
      message: contact.error ?? "Add the best way to reach you.",
      field: "contactValue",
    };
  }

  if (!validate.boolean(formData.get("consent"))) {
    return {
      status: "error",
      message: "Tick the box to say it's alright for Heran to contact you.",
      field: "consent",
    };
  }

  /* The token is optional. When present it is authorized properly — an
     expired or revoked link does not get to attach a response to itself —
     but a failure here downgrades to an unattached response rather than
     throwing her work away. */
  let invitationId: string | null = null;
  const rawToken = formData.get("token");
  if (typeof rawToken === "string" && rawToken.length > 0) {
    const authorized = await authorizeToken(rawToken);
    if (authorized.ok) invitationId = authorized.invitation.id;
  }

  const withdrawToken = generateToken();

  const store = await getStore();

  let response;
  try {
    response = await store.createResponse(
      {
        invitationId,
        firstName: name.value,
        contactMethod: method,
        contactValue: contact.value,
        generalLocation: validate.text(formData.get("generalLocation"), 80),
        introduction: validate.multiline(formData.get("introduction"), 1200),
        preferredTime: validate.text(formData.get("preferredTime"), 80),
      },
      hashToken(withdrawToken),
    );
  } catch (error) {
    console.error("[marriage/connect] could not store response", error);
    return {
      status: "error",
      message:
        "Something went wrong saving that, which is my fault and not yours. Try again in a moment, or text me directly.",
    };
  }

  /* Deliberately not awaited for its result's sake — but awaited all the
     same, because a serverless function that returns may be frozen before a
     floating promise resolves. notifyConnectionRequest never throws. */
  await notifyConnectionRequest(response);

  return {
    status: "done",
    firstName: name.value,
    withdrawUrl: withdrawUrl(withdrawToken),
  };
}

/**
 * Withdrawing interest.
 *
 * Marks the response withdrawn, which removes it from Heran's list and starts
 * the 30-day retention clock in the database (see the migration's
 * `marriage_retention_sweep`). No reason is asked for and none is recorded.
 */
export async function withdrawInterest(token: string): Promise<{ ok: boolean }> {
  const key = await rateLimit.clientKey("withdraw");
  const limited = rateLimit.check(
    key,
    rateLimit.LIMITS.withdraw.limit,
    rateLimit.LIMITS.withdraw.windowSeconds,
  );
  if (!limited.ok) return { ok: false };

  const store = await getStore();
  const response = await store.findResponseByWithdrawTokenHash(hashToken(token));

  /* Already withdrawn counts as success: she asked for her details to be
     gone, and they are. */
  if (!response) return { ok: false };
  if (response.withdrawnAt) return { ok: true };

  await store.withdrawResponse(response.id);
  return { ok: true };
}
