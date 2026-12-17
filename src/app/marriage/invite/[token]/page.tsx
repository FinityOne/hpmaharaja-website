import type { Metadata } from "next";
import { Cormorant_Garamond } from "next/font/google";
import Image from "next/image";
import Link from "next/link";

import InviteClosed from "@/components/marriage/invite/InviteClosed";
import { authorizeToken } from "@/lib/invitations/access";
import {
  INVITE_BIODATA_CTA,
  INVITE_BIODATA_NOTE,
  INVITE_CONNECT_CTA,
  INVITE_CONNECT_NOTE,
  INVITE_EXPLAINER,
  INVITE_EXPLAINER_HEADING,
  INVITE_EYEBROW,
  INVITE_GREETING,
  INVITE_GREETING_ANON,
  INVITE_HEADLINE,
  INVITE_LEDE,
  INVITE_PROFILE_CTA,
  INVITE_PROFILE_NOTE,
  invitePreamble,
} from "@/lib/invitations/content";
import { CONTACT, HERO_PHOTO } from "@/lib/marriage";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

/**
 * The personalised landing page.
 *
 * WHAT THIS PAGE IS NOT
 * ---------------------
 * It is not a second copy of the biodata. Every fact about Heran lives once,
 * at /marriage, and this page's job is to be the door: her name, his face, the
 * note he wrote for her, and three ways in. Duplicating the profile here would
 * mean two places to keep true, and she would read the same thing twice.
 *
 * NO ACCOUNT, NO TRACKING
 * -----------------------
 * Opening the link is the whole authentication story — the token in the URL is
 * the credential, and it is checked server-side on every request. Nothing is
 * written when she arrives: no view counts, no timestamps, no device or
 * location data, no pixel. Heran can see that he created an invitation and
 * whether she chose to reply. Whether she read it is her business.
 */

export const dynamic = "force-dynamic";

/**
 * Generic, and noindex on top of the header the middleware sets.
 *
 * The title carries no name — it is what shows in a shared screenshot, in the
 * tab bar on a borrowed phone, and in any link preview that ignores the robots
 * directives entirely.
 */
export const metadata: Metadata = {
  title: "A personal invitation",
  description: "A private introduction.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
  /* No openGraph or twitter block at all: a private link pasted into a group
     chat should unfurl as a bare URL, not as a card with his portrait and a
     headline about marriage. */
};

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const result = await authorizeToken(token);

  if (!result.ok) return <InviteClosed fontClass={cormorant.variable} />;

  const { invitation } = result;
  const name = invitation.recipientFirstName;

  /* Her name travels to the profile page the way the existing welcome gate
     expects it (src/lib/marriage.ts, GUEST_PARAMS), so the greeting carries
     through instead of resetting to the ungreeted version. */
  const profileHref = name
    ? `/marriage?for=${encodeURIComponent(name)}`
    : "/marriage";

  return (
    <div className={`mp ${cormorant.variable}`}>
      <main className="inv">
        <section className="inv-hero">
          <div className="inv-portrait">
            <Image
              src={HERO_PHOTO.src}
              alt={HERO_PHOTO.alt}
              fill
              sizes="(min-width: 640px) 320px, 60vw"
              className="inv-portrait-img"
              priority
            />
          </div>

          <p className="mp-eyebrow">{INVITE_EYEBROW}</p>

          <h1 className="inv-greeting">
            {name ? (
              <>
                {INVITE_GREETING}, <span className="inv-name">{name}</span>.
              </>
            ) : (
              INVITE_GREETING_ANON
            )}
          </h1>

          <p className="inv-headline">{INVITE_HEADLINE}</p>

          {invitation.referredBy ? (
            <p className="inv-preamble">{invitePreamble(invitation.referredBy)}</p>
          ) : null}

          <p className="inv-lede">{INVITE_LEDE}</p>
        </section>

        {/* The note Heran wrote for her, in his own words. Rendered as plain
            text split on blank lines — never as markup, so nothing pasted into
            the admin form can become HTML on her screen. */}
        {invitation.personalMessage ? (
          <section className="inv-note">
            {invitation.personalMessage.split(/\n{2,}/).map((para) => (
              <p key={para.slice(0, 32)} className="inv-note-para">
                {para}
              </p>
            ))}
            <p className="inv-note-sign">— Heran</p>
          </section>
        ) : null}

        <section className="inv-explainer">
          <h2 className="inv-h2">{INVITE_EXPLAINER_HEADING}</h2>
          {INVITE_EXPLAINER.map((para) => (
            <p key={para.slice(0, 32)} className="inv-explainer-para">
              {para}
            </p>
          ))}
        </section>

        <section className="inv-actions">
          <Link href={profileHref} className="mp-btn mp-btn-solid inv-btn">
            {INVITE_PROFILE_CTA}
          </Link>
          <p className="inv-action-note">{INVITE_PROFILE_NOTE}</p>

          <Link
            href={`/marriage/connect?t=${encodeURIComponent(token)}`}
            className="mp-btn mp-btn-ghost inv-btn"
          >
            {INVITE_CONNECT_CTA}
          </Link>
          <p className="inv-action-note">{INVITE_CONNECT_NOTE}</p>

          {invitation.biodataAccess ? (
            <>
              <Link
                href={`/marriage/invite/${encodeURIComponent(token)}/biodata`}
                className="mp-btn mp-btn-ghost inv-btn"
              >
                {INVITE_BIODATA_CTA}
              </Link>
              <p className="inv-action-note">{INVITE_BIODATA_NOTE}</p>
            </>
          ) : null}
        </section>

        <footer className="inv-foot">
          <p>
            Or just say hello directly —{" "}
            <a href={CONTACT.smsHref}>text me</a> or{" "}
            <a href={CONTACT.phoneHref}>call</a>.
          </p>
        </footer>
      </main>
    </div>
  );
}
