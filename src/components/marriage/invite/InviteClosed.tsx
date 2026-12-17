import Link from "next/link";

import { INVITE_CLOSED_BODY, INVITE_CLOSED_HEADING } from "@/lib/invitations/content";
import { CONTACT } from "@/lib/marriage";

/**
 * What a dead invitation looks like.
 *
 * Shown identically for an expired link, a revoked link and a token that never
 * existed — see the note in src/lib/invitations/access.ts. The three cases are
 * indistinguishable from the outside on purpose: separating them would tell
 * somebody guessing tokens when they had guessed a real one.
 *
 * It answers 200 rather than 404 for the same reason. A 404 on one token and a
 * 403 on another is an enumeration oracle built out of status codes.
 *
 * The one person this inconveniences — someone with a genuinely expired link —
 * is given the thing that actually helps, which is a way to ask for a new one.
 */
export default function InviteClosed({ fontClass }: { fontClass: string }) {
  return (
    <div className={`mp ${fontClass}`}>
      <main className="inv inv-closed">
        <section className="inv-closed-body">
          <p className="mp-eyebrow">Invitation</p>
          <h1 className="inv-closed-heading">{INVITE_CLOSED_HEADING}</h1>
          <p className="inv-closed-para">{INVITE_CLOSED_BODY}</p>

          <div className="inv-closed-actions">
            <a href={CONTACT.smsHref} className="mp-btn mp-btn-solid inv-btn">
              Ask Heran for a new link
            </a>
            <Link href="/marriage" className="mp-btn mp-btn-ghost inv-btn">
              Read the public page instead
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
