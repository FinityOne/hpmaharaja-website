/**
 * Hero content, kept out of the component so the copy can be edited without
 * touching layout.
 *
 * Everything here is rendered server-side into the HTML, which keeps the hero
 * readable for crawlers, for AI agents reading the raw page, and for anyone
 * whose JS never arrives.
 *
 * This file used to be four times longer. It carried a five-way rotating
 * identity panel, a boot sequence that printed facts while a counter climbed
 * to 100%, and a marquee of eight slogans — all of which the hero stopped
 * using when it was cut back to one headline and one button. The dead
 * builders went with them rather than sitting here looking load-bearing.
 */

import { VENTURES } from "./ventures";

/** Small counts read better spelled out in running prose than as digits. */
const NUMBER_WORDS = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
];

function spell(n: number): string {
  return NUMBER_WORDS[n] ?? String(n);
}

export type HeroFact = { label: string; value: string };

/**
 * The hairline fact strip under the portrait. Static, scannable, and not a
 * link — it adds context without competing with the one button above it.
 *
 * The venture count is derived rather than typed, so adding a fifth company
 * to `VENTURES` cannot leave the hero quietly claiming four.
 */
export function buildHeroFacts(): HeroFact[] {
  return [
    { label: "Ventures", value: spell(VENTURES.length) },
    { label: "Based", value: "Phoenix, Arizona" },
    { label: "Building since", value: "2013" },
  ];
}

/* `nextTourStop` lives in ./tour, which is where the rest of the schedule is.
   It used to be re-exported from here for the hero's live countdown; the
   countdown is gone and the home page imports it from ./tour directly. */
