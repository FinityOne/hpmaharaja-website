import type { Metadata } from "next";
import { Cormorant_Garamond } from "next/font/google";
import Link from "next/link";

import InviteClosed from "@/components/marriage/invite/InviteClosed";
import { authorizeBiodata } from "@/lib/invitations/access";
import {
  BIODATA_EYEBROW,
  BIODATA_HEADING,
  BIODATA_LEDE,
  BIODATA_PRINT_NOTE,
} from "@/lib/invitations/content";
import {
  BIRTH_TIME,
  CONTACT,
  CREDENTIALS,
  EDUCATION,
  FAMILY,
  FAMILY_NOTE,
  GREEN_FLAGS,
  JOURNEY,
  quickFacts,
} from "@/lib/marriage";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

/**
 * The private biodata — the formal, one-page version for her parents.
 *
 * A WEB PAGE, NOT A PDF
 * ---------------------
 * The traditional artefact here is a PDF or a photo of one, and both are worse
 * in every way that matters: a PDF is unreadable on a phone without pinching,
 * invisible to a screen reader when it is really a scan, impossible to revoke
 * once downloaded, and it lands in a Downloads folder where it outlives the
 * invitation. This is a page instead — it reflows, it reads aloud, it prints
 * cleanly from the browser, and access ends when the invitation does.
 *
 * NO PERMANENT PUBLIC URL
 * -----------------------
 * There is no file to serve, so there is no public object to leak — nothing in
 * /public, no storage bucket, no signed URL to forward. The page is rendered
 * per request behind `authorizeBiodata()`, which requires a live invitation
 * that was granted biodata permission. Revoke the invitation and this stops
 * answering immediately; there is no cached copy to catch up with.
 *
 * CONTENT LIVES ONCE
 * ------------------
 * Every fact is read from src/lib/marriage.ts, the same source the public
 * profile renders. This page is a different *arrangement* of it — terse, dense,
 * ordered the way a biodata is read rather than the way a story is told — not a
 * second copy of it. Editing a fact in that file changes both.
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Biodata",
  description: "A private document.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export default async function BiodataPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const result = await authorizeBiodata(token);

  if (!result.ok) return <InviteClosed fontClass={cormorant.variable} />;

  const facts = quickFacts();

  return (
    <div className={`mp ${cormorant.variable}`}>
      <main className="inv inv-bio">
        <header className="inv-bio-head">
          <p className="mp-eyebrow">{BIODATA_EYEBROW}</p>
          <h1 className="inv-bio-title">{BIODATA_HEADING}</h1>
          <p className="inv-lede">{BIODATA_LEDE}</p>
        </header>

        {/* A description list rather than a table: it is a set of
            label/value pairs, it reflows to one column on a phone without a
            horizontal scroll, and a screen reader announces each pairing. */}
        <section className="inv-bio-section">
          <h2 className="inv-h2">Personal</h2>
          <dl className="inv-bio-dl">
            {facts.map((fact) => (
              <div key={fact.label} className="inv-bio-row">
                <dt>{fact.label}</dt>
                <dd>
                  {fact.value}
                  {fact.note ? <span className="inv-bio-note"> · {fact.note}</span> : null}
                </dd>
              </div>
            ))}
            <div className="inv-bio-row">
              <dt>Time of birth</dt>
              <dd>{BIRTH_TIME}</dd>
            </div>
          </dl>
        </section>

        <section className="inv-bio-section">
          <h2 className="inv-h2">Education &amp; work</h2>
          <dl className="inv-bio-dl">
            <div className="inv-bio-row">
              <dt>Education</dt>
              <dd>
                {EDUCATION.degree}
                <span className="inv-bio-note"> · {EDUCATION.school}</span>
              </dd>
            </div>
            {CREDENTIALS.map((credential) => (
              <div key={credential.title} className="inv-bio-row">
                <dt>{credential.title}</dt>
                <dd>
                  {credential.figure}
                  {credential.unit ?? ""}
                  <span className="inv-bio-note"> · {credential.detail}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="inv-bio-section">
          <h2 className="inv-h2">Family</h2>
          <dl className="inv-bio-dl">
            {FAMILY.map((relative) => (
              <div key={relative.role} className="inv-bio-row">
                <dt>{relative.role}</dt>
                <dd>
                  {relative.name}
                  <span className="inv-bio-note"> · {relative.note}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="inv-bio-para">{FAMILY_NOTE}</p>
        </section>

        <section className="inv-bio-section">
          <h2 className="inv-h2">Where I&rsquo;ve lived</h2>
          <dl className="inv-bio-dl">
            {JOURNEY.map((stop) => (
              <div key={stop.place} className="inv-bio-row">
                <dt>{stop.period}</dt>
                <dd>{stop.place}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="inv-bio-section">
          <h2 className="inv-h2">What I&rsquo;m looking for</h2>
          <ul className="inv-bio-list">
            {GREEN_FLAGS.map((flag) => (
              <li key={flag.slice(0, 32)}>{flag}</li>
            ))}
          </ul>
        </section>

        <section className="inv-bio-section">
          <h2 className="inv-h2">Contact</h2>
          <dl className="inv-bio-dl">
            <div className="inv-bio-row">
              <dt>Phone</dt>
              <dd>
                <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
              </dd>
            </div>
            <div className="inv-bio-row">
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
              </dd>
            </div>
          </dl>
        </section>

        <footer className="inv-bio-foot">
          <p className="inv-bio-print">{BIODATA_PRINT_NOTE}</p>
          <div className="inv-closed-actions">
            <Link
              href={`/marriage/invite/${encodeURIComponent(token)}`}
              className="mp-btn mp-btn-ghost inv-btn"
            >
              Back to the invitation
            </Link>
            <Link
              href={`/marriage/connect?t=${encodeURIComponent(token)}`}
              className="mp-btn mp-btn-solid inv-btn"
            >
              I&rsquo;d like to connect
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
