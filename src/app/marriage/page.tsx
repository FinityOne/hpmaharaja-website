import type { Metadata } from "next";
import { Cormorant_Garamond } from "next/font/google";
import Image from "next/image";
import Link from "next/link";

import BiodataTable from "@/components/marriage/BiodataTable";
import CountUp from "@/components/marriage/CountUp";
import CtaTitle from "@/components/marriage/CtaTitle";
import FactGrid from "@/components/marriage/FactGrid";
import GalleryGrid from "@/components/marriage/GalleryGrid";
import HeroRotator from "@/components/marriage/HeroRotator";
import HobbyGrid from "@/components/marriage/HobbyGrid";
import IntentCards from "@/components/marriage/IntentCards";
import IntroVideo from "@/components/marriage/IntroVideo";
import MatchMeter from "@/components/marriage/MatchMeter";
import ScrollProgress from "@/components/marriage/ScrollProgress";
import SectionDrift from "@/components/marriage/SectionDrift";
import SectionMotif from "@/components/marriage/SectionMotif";
import SlotPicker from "@/components/marriage/SlotPicker";
import StickyCta from "@/components/marriage/StickyCta";
import StoryTimeline from "@/components/marriage/StoryTimeline";
import ValueGrid from "@/components/marriage/ValueGrid";
import WelcomeGate from "@/components/marriage/WelcomeGate";
import {
  ABOUT_GREETING,
  ABOUT_LETTER,
  ABOUT_SIGNOFF,
  APPROACH,
  BIODATA_HEADING,
  BIODATA_NOTE,
  BIODATA_PRIVATE_NOTE,
  BIODATA_REQUEST_CTA,
  CONNECT_HEADING,
  CONNECT_INTENTS,
  CONNECT_LINE,
  CONNECT_VOLUNTARY,
  CREDENTIALS,
  EDUCATION,
  FAMILIES_WELCOME,
  FAMILY_NOTE,
  FILTER_NOTE,
  FUTURE,
  FUTURE_LEAD,
  GALLERY,
  GALLERY_CATEGORIES,
  GREEN_FLAGS,
  HERO_HEADLINE,
  HERO_LINES,
  HERO_PHOTO,
  HERO_PRIMARY_CTA,
  HERO_SECONDARY_CTA,
  HERO_SUPPORT,
  HOBBIES,
  JOURNEY,
  MATCH_DEALBREAKER,
  MATCH_INTRO,
  MATCH_QUESTIONS,
  MATCH_VERDICTS,
  MEET,
  MEET_LEAD,
  MEET_NOTE,
  NOT_A_FIT,
  PROMISES,
  PUBLIC_BIODATA,
  PUBLIC_CONTACT,
  PUBLIC_FAMILY,
  SIDE_NOTE,
  STORY,
  STORY_CLOSE,
  TIMELINE,
  TIMELINE_NOTE,
  VALUES,
  ageOn,
  quickFacts,
} from "@/lib/marriage";

/* The one serif on the site, scoped to this page by the `.mp` wrapper. The
   rest of hpmaharaja.com is deliberately neutral and technical; this page is
   the one place that should read as warm rather than as a spec sheet. */
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  title: "A personal introduction",
  description:
    "Heran Patel — Gujarati, pure vegetarian, based in Phoenix, Arizona. A personal introduction: who I am, the life I'd like to build, and who I hope to meet.",
  alternates: { canonical: "/marriage" },
  /* This page is shared by link, not found by search. It is personal rather
     than secret — anyone holding the link can read it — but it should never
     appear in results, be followed onwards, or be cached as a snippet, and
     the sensitive half of the biodata is kept off it entirely (see
     PUBLIC_BIODATA vs PRIVATE_BIODATA). /robots.txt disallows the path and
     the sitemap omits it; this is the per-page half of the same decision. */
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
  openGraph: {
    type: "profile",
    title: "Heran Patel — a personal introduction",
    description:
      "Who I am, the life I'd like to build, and who I hope to meet. Shared by link.",
    url: "/marriage",
    images: [{ url: HERO_PHOTO.src, alt: HERO_PHOTO.alt }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Heran Patel — a personal introduction",
    description: "Who I am, the life I'd like to build, and who I hope to meet.",
    images: [HERO_PHOTO.src],
  },
};

/* The hero prints his age, so the page is re-rendered daily rather than
   freezing whatever it was on the day of the last deploy. */
export const revalidate = 86400;

/* The progress rail's contents, in page order. The introduction video is
   deliberately absent: it renders nothing until `INTRO_VIDEO.src` is set, and
   a rail entry pointing at a section that isn't there would be a dead link.
   Add `{ id: "video", label: "A minute with me" }` after "match" when the
   film exists. */
const CHAPTERS = [
  { id: "facts", label: "At a glance" },
  { id: "story", label: "My story" },
  { id: "gallery", label: "A glimpse" },
  { id: "values", label: "What I value" },
  { id: "work", label: "What I do" },
  { id: "roots", label: "Where I'm from" },
  { id: "future", label: "The future" },
  { id: "pace", label: "My pace" },
  { id: "meet", label: "Who I hope to meet" },
  { id: "match", label: "Are we a match?" },
  { id: "biodata", label: "The biodata" },
  { id: "connect", label: "Let's connect" },
];

export default function MarriagePage() {
  const age = ageOn();

  return (
    <div className={`mp ${cormorant.variable}`}>
      {/* Only ever appears for a personalized link (/marriage?for=Name), and
          only after mount — the server-rendered page is the whole profile. */}
      <WelcomeGate />
      <ScrollProgress chapters={CHAPTERS} />

      {/* ------------------------------------------------------------ HERO */}
      <section className="mp-hero">
        <div className="mp-hero-media">
          <Image
            src={HERO_PHOTO.src}
            alt={HERO_PHOTO.alt}
            fill
            priority
            sizes="100vw"
            className="mp-hero-img"
          />
          <span className="mp-hero-scrim" aria-hidden="true" />
        </div>

        {/* Petals drift across the hero. Decorative only, and stilled
            entirely under prefers-reduced-motion. */}
        <div className="mp-petals" aria-hidden="true">
          {Array.from({ length: 9 }).map((_, i) => (
            <span key={i} className={`mp-petal mp-petal-${i + 1}`} />
          ))}
        </div>

        <div className="mp-hero-body">
          <p className="mp-hero-kicker">Heran Patel</p>
          <h1 className="mp-hero-headline">{HERO_HEADLINE}</h1>
          <p className="mp-hero-support">{HERO_SUPPORT}</p>

          <ul className="mp-hero-chips">
            <li>{age} years old</li>
            <li>Phoenix, Arizona</li>
            <li>Gujarati · Patel</li>
            <li>Pure veg</li>
          </ul>

          <div className="mp-hero-ctas">
            <a className="mp-btn mp-btn-solid" href="#connect">
              {HERO_PRIMARY_CTA}
            </a>
            <a className="mp-btn mp-btn-ghost" href="#story">
              {HERO_SECONDARY_CTA}
            </a>
          </div>

          <HeroRotator lines={HERO_LINES} />
        </div>
      </section>

      {/* -------------------------------------------------------- AT A GLANCE */}
      <section id="facts" className="mp-section">
        <SectionDrift count={5} />
        <div className="mp-wrap">
          <header className="mp-head reveal">
            <p className="mp-eyebrow">01 — At a glance</p>
            <h2 className="mp-h2">The short version, in one screen.</h2>
            <p className="mp-lede">Tap any of these for the real answer.</p>
          </header>
          <div className="reveal">
            <FactGrid facts={quickFacts()} />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ MY STORY */}
      <section id="story" className="mp-section mp-section-cream">
        <SectionDrift count={4} />
        <div className="mp-wrap mp-wrap-narrow">
          <header className="mp-head reveal">
            <p className="mp-eyebrow">02 — My story</p>
            <h2 className="mp-h2">A letter first, then the long way round.</h2>
          </header>

          <div className="mp-letter reveal">
            <p className="mp-letter-greeting">{ABOUT_GREETING}</p>
            {ABOUT_LETTER.map((para) => (
              <p key={para.slice(0, 24)} className="mp-letter-para">
                {para}
              </p>
            ))}
            <SectionMotif variant="lotus" />
            <p className="mp-letter-sign">{ABOUT_SIGNOFF}</p>
          </div>

          <StoryTimeline chapters={STORY} />

          <p className="mp-footnote reveal">{STORY_CLOSE}</p>
        </div>
      </section>

      {/* --------------------------------------------- A GLIMPSE INTO MY LIFE */}
      <section id="gallery" className="mp-section">
        <div className="mp-wrap">
          <header className="mp-head reveal">
            <p className="mp-eyebrow">03 — A glimpse into my life</p>
            <h2 className="mp-h2">Same person, different nights.</h2>
            <p className="mp-lede">
              Pick a corner of it, or scroll through the lot.
            </p>
          </header>
          <div className="reveal">
            <GalleryGrid shots={GALLERY} categories={GALLERY_CATEGORIES} />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------- VALUES & LIFESTYLE */}
      <section id="values" className="mp-section mp-section-gold">
        <SectionDrift count={5} />
        <div className="mp-wrap">
          <header className="mp-head reveal">
            <p className="mp-eyebrow">04 — What I value</p>
            <h2 className="mp-h2">How the life actually runs.</h2>
          </header>

          <ValueGrid values={VALUES} />

          <header className="mp-head mp-head-mid reveal">
            <h3 className="mp-h3">And what a Saturday looks like</h3>
            <p className="mp-lede">Tap one.</p>
          </header>
          <div className="reveal">
            <HobbyGrid hobbies={HOBBIES} />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- THE WORK */}
      <section id="work" className="mp-section mp-section-ink">
        <SectionDrift count={6} tone="gold" />
        <div className="mp-wrap">
          <header className="mp-head reveal">
            <p className="mp-eyebrow">05 — What I do</p>
            <h2 className="mp-h2">I build things. Some of them are companies.</h2>
          </header>
          <ul className="mp-cred-list">
            {CREDENTIALS.map((c) => (
              <li key={c.title} className="mp-cred reveal">
                <p className="mp-cred-figure">
                  <CountUp value={Number(c.figure)} unit={c.unit ?? ""} />
                </p>
                <h3 className="mp-cred-title">{c.title}</h3>
                <p className="mp-cred-detail">{c.detail}</p>
              </li>
            ))}
          </ul>
          <div className="mp-cred-foot reveal">
            <p>
              <strong>{EDUCATION.degree}</strong>
              <br />
              {EDUCATION.school}
            </p>
            <p>{SIDE_NOTE}</p>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- THE ROOTS */}
      <section id="roots" className="mp-section">
        <div className="mp-wrap">
          <header className="mp-head reveal">
            <p className="mp-eyebrow">06 — Where I&rsquo;m from</p>
            <h2 className="mp-h2">London, then California, now Arizona.</h2>
          </header>

          <ol className="mp-journey">
            {JOURNEY.map((stop) => (
              <li key={stop.place} className="mp-journey-stop reveal">
                <span className="mp-journey-dot" aria-hidden="true" />
                <p className="mp-journey-period">{stop.period}</p>
                <h3 className="mp-journey-place">{stop.place}</h3>
                <p className="mp-journey-note">{stop.note}</p>
              </li>
            ))}
          </ol>

          <div className="mp-family reveal">
            <h3 className="mp-h3">My family</h3>
            <ul className="mp-family-list">
              {PUBLIC_FAMILY.map((person) => (
                <li key={person.role}>
                  <p className="mp-family-role">{person.role}</p>
                  <p className="mp-family-note">{person.detail}</p>
                </li>
              ))}
            </ul>
            <p className="mp-family-blurb">{FAMILY_NOTE}</p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ THE FUTURE I ENVISION */}
      <section id="future" className="mp-section mp-section-cream">
        <SectionDrift count={5} />
        <div className="mp-wrap">
          <header className="mp-head reveal">
            <p className="mp-eyebrow">07 — The future I envision</p>
            <h2 className="mp-h2">The marriage I&rsquo;d like us to build.</h2>
            <p className="mp-lede">{FUTURE_LEAD}</p>
          </header>

          <ul className="mp-future">
            {FUTURE.map((item) => (
              <li key={item.title} className="mp-future-item reveal">
                <h3 className="mp-future-title">{item.title}</h3>
                <p className="mp-future-body">{item.body}</p>
              </li>
            ))}
          </ul>

          <div className="reveal">
            <SectionMotif variant="diya" />
          </div>

          <header className="mp-head mp-head-mid reveal">
            <h3 className="mp-h3">And how I&rsquo;d show up in it</h3>
          </header>
          <ul className="mp-promises">
            {PROMISES.map((p) => (
              <li key={p.title} className="reveal">
                <h4 className="mp-promise-title">{p.title}</h4>
                <p className="mp-promise-line">{p.line}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------------------ MY PACE */}
      <section id="pace" className="mp-section">
        <div className="mp-wrap mp-wrap-narrow">
          <header className="mp-head reveal">
            <p className="mp-eyebrow">08 — My pace</p>
            <h2 className="mp-h2">I know what I want. I&rsquo;m not in a rush about it.</h2>
          </header>
          <div className="reveal">
            <SectionMotif variant="path" />
          </div>
          <ol className="mp-timeline">
            {TIMELINE.map((phase) => (
              <li key={phase.label} className="reveal">
                <p className="mp-timeline-window">{phase.window}</p>
                <h3 className="mp-timeline-label">{phase.label}</h3>
                <p className="mp-timeline-note">{phase.note}</p>
              </li>
            ))}
          </ol>
          <p className="mp-footnote reveal">{TIMELINE_NOTE}</p>
        </div>
      </section>

      {/* ------------------------------------------------- WHO I HOPE TO MEET */}
      <section id="meet" className="mp-section mp-section-gold">
        <SectionDrift count={5} />
        <div className="mp-wrap">
          <header className="mp-head reveal">
            <p className="mp-eyebrow">09 — Who I hope to meet</p>
            <h2 className="mp-h2">Said warmly, and said plainly.</h2>
          </header>

          <p className="mp-quote reveal">{MEET_LEAD}</p>

          <ul className="mp-hopes">
            {MEET.map((hope) => (
              <li key={hope.title} className="mp-hope reveal">
                <h3 className="mp-hope-title">{hope.title}</h3>
                <p className="mp-hope-body">{hope.body}</p>
              </li>
            ))}
          </ul>

          <p className="mp-footnote reveal">{MEET_NOTE}</p>

          <div className="reveal">
            <SectionMotif variant="dandiya" />
          </div>

          <div className="mp-columns">
            <div className="mp-col mp-col-good reveal">
              <h3 className="mp-h3">What I&rsquo;ll bring</h3>
              <ul className="mp-list">
                {GREEN_FLAGS.map((line) => (
                  <li key={line.slice(0, 20)}>
                    <span className="mp-bullet mp-bullet-good" aria-hidden="true" />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mp-col mp-col-bad reveal">
              <h3 className="mp-h3">Probably not a fit if&hellip;</h3>
              <ul className="mp-list">
                {NOT_A_FIT.map((line) => (
                  <li key={line.slice(0, 20)}>
                    <span className="mp-bullet mp-bullet-bad" aria-hidden="true" />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="mp-footnote reveal">{FILTER_NOTE}</p>
        </div>
      </section>

      {/* -------------------------------------------------------- THE METER */}
      <section id="match" className="mp-section mp-section-rose">
        <SectionDrift count={6} />
        <div className="mp-wrap mp-wrap-narrow">
          <header className="mp-head reveal">
            <p className="mp-eyebrow">10 — Your turn</p>
            <h2 className="mp-h2">The compatibility calculator.</h2>
            <p className="mp-lede">Nine honest questions. Watch the bar move.</p>
          </header>
          <div className="reveal">
            <MatchMeter
              questions={MATCH_QUESTIONS}
              verdicts={MATCH_VERDICTS}
              dealbreaker={MATCH_DEALBREAKER}
              intro={MATCH_INTRO}
            />
          </div>
        </div>
      </section>

      {/* ---------------------------------------- PERSONAL INTRODUCTION VIDEO */}
      {/* Renders nothing at all until there is a real film to play. */}
      <IntroVideo />

      {/* ------------------------------------------------------- THE BIODATA */}
      <section id="biodata" className="mp-section">
        <div className="mp-wrap mp-wrap-narrow">
          <header className="mp-head reveal">
            <p className="mp-eyebrow">11 — The biodata</p>
            <h2 className="mp-h2">{BIODATA_HEADING}</h2>
            <p className="mp-lede">{BIODATA_NOTE}</p>
          </header>

          <div className="reveal">
            <BiodataTable rows={PUBLIC_BIODATA} />
          </div>

          <aside className="mp-private reveal">
            <h3 className="mp-private-title">What&rsquo;s not on this page</h3>
            <p className="mp-private-line">{BIODATA_PRIVATE_NOTE}</p>
            <a
              className="mp-btn mp-btn-ghost"
              href={`mailto:${PUBLIC_CONTACT.email}?subject=${encodeURIComponent(
                "Detailed biodata request",
              )}`}
            >
              {BIODATA_REQUEST_CTA}
            </a>
          </aside>
        </div>
      </section>

      {/* -------------------------------------------------------- THE CONTACT */}
      <section id="connect" className="mp-section mp-section-rose">
        <SectionDrift count={6} />
        <div className="mp-wrap mp-wrap-narrow">
          <div className="mp-cta reveal">
            <p className="mp-eyebrow">12 — Let&rsquo;s connect</p>
            <CtaTitle />
            <p className="mp-cta-line">{CONNECT_LINE}</p>
          </div>

          <IntentCards intents={CONNECT_INTENTS} />

          <div className="mp-cta reveal">
            <h3 className="mp-h3">{CONNECT_HEADING}</h3>
            <ol className="mp-steps">
              {APPROACH.map((step) => (
                <li key={step.step}>
                  <p className="mp-step-num">{step.step}</p>
                  <div>
                    <h4 className="mp-step-title">{step.title}</h4>
                    <p className="mp-step-line">{step.line}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mp-cta-actions">
              <a className="mp-btn mp-btn-solid" href={PUBLIC_CONTACT.phoneHref}>
                Call me
              </a>
              <a className="mp-btn mp-btn-ghost" href={PUBLIC_CONTACT.smsHref}>
                Send a text
              </a>
            </div>

            {/* Appears once the browser has read the clock. The two buttons
                above stay the fallback for anyone without JavaScript. */}
            <div id="slots">
              <SlotPicker />
            </div>

            <ul className="mp-cta-list">
              <li>
                <span className="mp-eyebrow">Email</span>
                <a href={`mailto:${PUBLIC_CONTACT.email}`}>{PUBLIC_CONTACT.email}</a>
              </li>
              <li>
                <span className="mp-eyebrow">Instagram</span>
                <a href={PUBLIC_CONTACT.instagramHref} target="_blank" rel="noreferrer">
                  {PUBLIC_CONTACT.instagram}
                </a>
              </li>
            </ul>

            <SectionMotif variant="knot" />

            <p className="mp-cta-families">{FAMILIES_WELCOME}</p>
            <p className="mp-cta-voluntary">{CONNECT_VOLUNTARY}</p>

            <p className="mp-cta-more">
              Curious what I do all day?{" "}
              <Link href="/ventures">See the ventures</Link> or{" "}
              <Link href="/articles">read something I wrote</Link>.
            </p>
          </div>
        </div>
      </section>

      <StickyCta phoneHref={PUBLIC_CONTACT.phoneHref} smsHref={PUBLIC_CONTACT.smsHref} />
    </div>
  );
}
