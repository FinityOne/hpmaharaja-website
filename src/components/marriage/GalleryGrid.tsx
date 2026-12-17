"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

import type { Shot, ShotCategory } from "@/lib/marriage";

type Category = ShotCategory | "all";

/**
 * The photography gallery: a responsive masonry-ish grid with category
 * chips above it.
 *
 * Every photograph is in the markup from the first paint — filtering hides
 * cards rather than fetching anything, so a reader without JavaScript gets
 * the whole gallery and simply no chips. The chips are a `radiogroup` so a
 * keyboard reads them as one control with one answer rather than as six
 * unrelated buttons, and the grid announces its own count politely when the
 * filter changes.
 *
 * Only categories that actually have photographs behind them get a chip, so
 * adding a `Shot` is the only step needed to light one up.
 */
export default function GalleryGrid({
  shots,
  categories,
}: {
  shots: Shot[];
  categories: { id: Category; label: string }[];
}) {
  const [active, setActive] = useState<Category>("all");

  const available = useMemo(
    () =>
      categories.filter(
        (category) =>
          category.id === "all" || shots.some((shot) => shot.category === category.id),
      ),
    [categories, shots],
  );

  const shown = useMemo(
    () => (active === "all" ? shots : shots.filter((shot) => shot.category === active)),
    [active, shots],
  );

  const activeLabel = available.find((category) => category.id === active)?.label ?? "";

  return (
    <div className="mp-gallery">
      {/* Toggle buttons rather than a radiogroup: a `role="radio"` set is
          expected to move selection with the arrow keys, and these don't —
          every chip is simply tabbable. `aria-pressed` is the honest
          description of what the control actually does. */}
      <div className="mp-gallery-chips" role="group" aria-label="Filter photographs">
        {available.map((category) => {
          const isOn = category.id === active;
          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={isOn}
              className={`mp-chip${isOn ? " is-on" : ""}`}
              onClick={() => setActive(category.id)}
            >
              {category.label}
            </button>
          );
        })}
      </div>

      <ul className="mp-gallery-grid">
        {shots.map((shot) => {
          const visible = shown.includes(shot);
          return (
            <li
              key={shot.src}
              className={`mp-gallery-cell${shot.wide ? " is-wide" : ""}${
                visible ? "" : " is-hidden"
              }`}
              /* Hidden cards leave the accessibility tree and the tab order
                 entirely, rather than sitting there at zero opacity for a
                 screen reader to read out. */
              hidden={!visible}
            >
              <figure className="mp-gallery-figure">
                <Image
                  src={shot.src}
                  alt={shot.alt}
                  width={shot.wide ? 1400 : 760}
                  height={shot.wide ? 950 : 950}
                  sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 30vw"
                  className="mp-gallery-img"
                  loading="lazy"
                />
                <figcaption className="mp-gallery-caption">
                  <span className="mp-gallery-tag">{shot.tag}</span>
                  {shot.caption}
                </figcaption>
              </figure>
            </li>
          );
        })}
      </ul>

      <p className="mp-gallery-count" aria-live="polite">
        {active === "all"
          ? `${shots.length} photographs`
          : `${shown.length} of ${shots.length} — ${activeLabel}`}
      </p>
    </div>
  );
}
