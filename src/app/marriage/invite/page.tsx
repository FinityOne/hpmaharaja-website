import type { Metadata } from "next";
import { Cormorant_Garamond } from "next/font/google";
import Link from "next/link";

import BiodataTable from "@/components/marriage/BiodataTable";
import SectionMotif from "@/components/marriage/SectionMotif";
import {
  BIODATA_HEADING,
  FAMILY,
  FAMILY_NOTE,
  INVITE_BACK,
  INVITE_HEADING,
  INVITE_LEAD,
  INVITE_LOCKED_HEADING,
  INVITE_LOCKED_LINE,
  PRIVATE_BIODATA,
  PUBLIC_BIODATA,
  PUBLIC_CONTACT,
} from "@/lib/marriage";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Detailed biodata",
  /* Hardest no available. This route can hold an exact birth time and his
     parents' full names, so it must never be indexed, followed, cached or
     snippeted, and it is excluded from robots.txt and the sitemap too. */
  robots: {
    index: false,
    follow: false,
    nocache: true,
    noarchive: true,
    nosnippet: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

/**
 * The detailed biodata, behind a private invitation.
 *
 * HOW THE GATE WORKS, AND WHAT IT IS FOR
 * --------------------------------------
 * Heran sends /marriage/invite?code=<code> to a family who have asked for
 * the full version. The code is compared against MARRIAGE_INVITE_CODE, which
 * lives in the Vercel project environment and never reaches the browser.
 *
 * It is a courtesy lock, not a vault: anyone forwarded the link can read it,
 * exactly like the PDF biodata it replaces. What it does buy is real —
 * nothing sensitive is in the HTML of a page that can be reached by
 * guessing, scraped from the public profile, or served to a crawler.
 *
 * With no MARRIAGE_INVITE_CODE set, the page locks for everyone, which is
 * the safe direction to fail in: an unset secret must never mean "open".
 *
 * Reading searchParams makes this route dynamic, which is correct here —
 * a cached render of a gated page is precisely the thing to avoid.
 */
export default async function MarriageInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const expected = process.env.MARRIAGE_INVITE_CODE?.trim();
  const given = (await searchParams).code;
  const supplied = (Array.isArray(given) ? given[0] : given)?.trim();

  const unlocked = Boolean(expected) && supplied === expected;

  return (
    <div className={`mp ${cormorant.variable}`}>
      <section className="mp-section mp-section-cream mp-section-tall">
        <div className="mp-wrap mp-wrap-narrow">
          {unlocked ? (
            <>
              <header className="mp-head">
                <p className="mp-eyebrow">Heran Patel · private</p>
                <h1 className="mp-h2">{INVITE_HEADING}</h1>
                <p className="mp-lede">{INVITE_LEAD}</p>
              </header>

              <h2 className="mp-h3">{BIODATA_HEADING}</h2>
              <BiodataTable rows={PUBLIC_BIODATA} />

              <h2 className="mp-h3 mp-private-heading">The details kept off the public page</h2>
              <BiodataTable rows={PRIVATE_BIODATA} tone="private" />

              <div className="mp-family">
                <h2 className="mp-h3">My family</h2>
                <ul className="mp-family-list">
                  {FAMILY.map((person) => (
                    <li key={person.name}>
                      <p className="mp-family-role">{person.role}</p>
                      <p className="mp-family-name">{person.name}</p>
                      <p className="mp-family-note">{person.note}</p>
                    </li>
                  ))}
                </ul>
                <p className="mp-family-blurb">{FAMILY_NOTE}</p>
              </div>

              <SectionMotif variant="knot" />

              <p className="mp-footnote">
                Shared with you privately. Please don&rsquo;t post it anywhere.
              </p>
            </>
          ) : (
            <>
              <header className="mp-head">
                <p className="mp-eyebrow">Heran Patel · private</p>
                <h1 className="mp-h2">{INVITE_LOCKED_HEADING}</h1>
                <p className="mp-lede">{INVITE_LOCKED_LINE}</p>
              </header>

              <div className="mp-cta-actions">
                <a className="mp-btn mp-btn-solid" href={PUBLIC_CONTACT.smsHref}>
                  Text me
                </a>
                <a
                  className="mp-btn mp-btn-ghost"
                  href={`mailto:${PUBLIC_CONTACT.email}?subject=${encodeURIComponent(
                    "Detailed biodata request",
                  )}`}
                >
                  Email me
                </a>
              </div>
            </>
          )}

          <p className="mp-cta-more">
            <Link href="/marriage">{INVITE_BACK}</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
