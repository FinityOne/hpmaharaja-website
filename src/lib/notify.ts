import "server-only";

import { SITE_URL } from "@/lib/seo";
import { contactMethodLabel, type ConnectionResponse } from "@/lib/invitations/types";

/**
 * Telling Heran that someone has written back.
 *
 * There was no notification infrastructure on the site to reuse — every other
 * page hands off to the visitor's own mail or messages app — so this is the
 * first of it, kept to one function and one optional provider.
 *
 *   RESEND_API_KEY   send via Resend's HTTP API
 *   NOTIFY_EMAIL     where to send (defaults to the site contact address)
 *   NOTIFY_FROM      verified sender for the provider
 *
 * With no key configured it logs a one-line summary to the server log and
 * returns — the response is already safely stored and visible in the admin
 * list, so a missing provider must never fail her submission.
 *
 * WHAT GOES IN THE EMAIL
 * ----------------------
 * Her first name, how she would like to be reached, roughly where she is, and
 * a link to the admin page. That is what Heran needs to decide when to reply.
 *
 * Her actual contact details and anything she wrote in the introduction box do
 * NOT travel in the notification. Email is not a confidential channel, it
 * lands in a mailbox synced to several devices, and there is no reason to copy
 * a stranger's phone number into it when the admin page is one tap away. This
 * is the "avoid sending sensitive personal information through insecure
 * notification channels" rule applied literally.
 */

export type NotifyResult = { delivered: boolean; reason?: string };

function summary(response: ConnectionResponse): { subject: string; lines: string[] } {
  const where = response.generalLocation ? ` from ${response.generalLocation}` : "";

  return {
    subject: `${response.firstName} would like to connect`,
    lines: [
      `${response.firstName}${where} has expressed interest through a marriage invitation link.`,
      "",
      `Preferred contact: ${contactMethodLabel(response.contactMethod)}`,
      response.preferredTime ? `Best time to talk: ${response.preferredTime}` : "",
      response.introduction ? "She left a note as well." : "",
      "",
      "Her contact details and her note are on the admin page — they are",
      "deliberately not copied into this email.",
      "",
      `${SITE_URL}/admin/marriage/invitations`,
    ].filter((line, index, all) => line !== "" || all[index - 1] !== ""),
  };
}

export async function notifyConnectionRequest(
  response: ConnectionResponse,
): Promise<NotifyResult> {
  const { subject, lines } = summary(response);
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL ?? "heran@finityone.com";
  const from = process.env.NOTIFY_FROM;

  if (!apiKey || !from) {
    console.info(`[marriage/connect] ${subject} — no email provider configured.`);
    return { delivered: false, reason: "no-provider" };
  }

  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, text: lines.join("\n") }),
    });

    if (!result.ok) {
      const body = await result.text().catch(() => "");
      console.error(`[marriage/connect] notification failed: ${result.status} ${body.slice(0, 200)}`);
      return { delivered: false, reason: `provider-${result.status}` };
    }

    return { delivered: true };
  } catch (error) {
    /* Never surface a provider outage to her as a failed submission. */
    console.error("[marriage/connect] notification threw", error);
    return { delivered: false, reason: "provider-error" };
  }
}
