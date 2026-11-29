import Link from "next/link";

import { buildHeroFacts } from "@/lib/hero";
import { OG_IMAGE, OG_IMAGE_ALT } from "@/lib/seo";

import HeroField from "./HeroField";

/**
 * The home page hero.
 *
 * It used to hold seven things at once: a name, an alias, a thesis, a blurb,
 * three buttons, a boot sequence counting to 100%, a five-way rotating
 * identity panel with a link in each, a live clock and tour countdown, and a
 * marquee of eight slogans. Impressive to build, and it answered the one
 * question a first-time visitor actually has — what is this? — last, if at
 * all. Eleven links competing inside one screen is the same as none.
 *
 * So: one headline that says what he does, one sentence of evidence, one
 * button. The portrait stays because it is the page's largest contentful
 * paint and the only thing here that is not words, and the fact strip stays
 * because it is scannable information rather than another thing to click.
 *
 * The headline carries the name itself rather than leaving it to an eyebrow.
 * Name queries are what this site has to answer — see the JSON-LD in the
 * layout — so "Heran Patel" belongs in the h1, and the rest of the sentence
 * is what makes the h1 worth reading.
 *
 * Still entirely server-rendered. `HeroField` is the one client piece, and
 * it only paints ambient texture behind the type.
 */
export default function Hero() {
  const facts = buildHeroFacts();

  return (
    <section id="hero" className="hero">
      <div className="hero-stage">
        <HeroField />

        <div className="hero-stage-inner max-w-7xl mx-auto px-6 lg:px-10">
          <div className="hero-lede">
            <p className="label">Heran Patel · aka HP Maharaja · Phoenix, Arizona</p>

            <h1 className="hero-name display text-ink">
              Heran Patel builds software, real estate, and live Garba at
              national scale.
            </h1>

            <p className="hero-blurb text-ink_2">
              Four ventures out of Phoenix, a Raas Garba tour that has brought more
              than fifty thousand people onto the floor, and thirteen years of
              writing about what chasing all of it costs.
            </p>

            {/* One destination. The navigation handles everywhere else. */}
            <div className="hero-actions">
              <Link href="/ventures" className="btn btn-solid group">
                See what I&rsquo;ve built
                <span className="arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ---- Full-bleed portrait ---- */}
      <div className="hero-portrait-band">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="hero-portrait"
          src={OG_IMAGE}
          alt={OG_IMAGE_ALT}
          width={2400}
          height={1350}
          /* High priority: this is the largest contentful paint. */
          fetchPriority="high"
          decoding="async"
          className="hero-portrait"
        />
      </div>

      {/* ---- Static fact strip. Information, not navigation. ---- */}
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <dl className="grid grid-cols-3 border-b border-line">
          {facts.map((fact) => (
            <div key={fact.label} className="hero-fact border-t border-line py-7">
              <dt className="label mb-2">{fact.label}</dt>
              <dd className="text-xl sm:text-2xl font-semibold tracking-tight">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
