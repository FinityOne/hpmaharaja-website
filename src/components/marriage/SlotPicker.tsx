"use client";

import { useEffect, useMemo, useState } from "react";

import {
  CONTACT,
  HOST_TZ_LABEL,
  HOST_UTC_OFFSET_HOURS,
  HOST_TIME_ZONE,
  SLOTS_CONFIRM,
  SLOTS_EMPTY,
  SLOTS_HEADING,
  SLOTS_INTRO,
  SLOT_DAYS,
  SLOT_LEAD_HOURS,
  SLOT_MINUTES,
  SLOT_WINDOWS,
} from "@/lib/marriage";
import useGuestName from "./useGuestName";

/**
 * Pick a thirty-minute slot in the next few days.
 *
 * WHAT THIS IS, AND IS NOT
 * ------------------------
 * There is no backend here and no calendar integration, so this does not
 * book anything — it cannot hold the time or stop two people choosing the
 * same one. What it does is remove the hardest part of a cold first contact:
 * knowing what to say. She picks a time and gets a text already written,
 * addressed and timezone-correct, and only has to hit send. Heran confirms
 * like a human.
 *
 * That is deliberately honest in the copy too: the button says "Text me to
 * confirm", not "Book". Pretending to reserve a slot nothing is reserving
 * would be worse than this.
 *
 * TIME ZONES
 * ----------
 * The one thing it must not get wrong. Slots are defined as wall-clock hours
 * in Phoenix, converted to absolute instants, then displayed in *her* local
 * time by the browser. The message carries both, so neither person has to do
 * the arithmetic that scheduling usually fails on.
 *
 * Arizona does not observe daylight saving, so Phoenix is a fixed UTC-7 and
 * the conversion is plain arithmetic rather than a timezone library.
 *
 * Everything is computed after mount — it depends on the reader's clock and
 * timezone, so rendering it on the server would both be wrong and break
 * hydration. Until then, and forever without JavaScript, the ordinary call
 * and text buttons above remain the way through.
 */

type Slot = { start: Date; key: string };
type Day = { key: string; label: string; sub: string; slots: Slot[] };

/** The Y/M/D it currently is in Phoenix, regardless of where the reader is. */
function phoenixToday(now: Date): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: HOST_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const [y, m, d] = parts.split("-").map(Number);
  return { y, m, d };
}

/** A Phoenix wall-clock time on a given Phoenix date, as an absolute instant. */
function phoenixInstant(y: number, m: number, d: number, hhmm: string): Date {
  const [hh, mm] = hhmm.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh - HOST_UTC_OFFSET_HOURS, mm));
}

function buildDays(now: Date): Day[] {
  const earliest = now.getTime() + SLOT_LEAD_HOURS * 3600_000;
  const { y, m, d } = phoenixToday(now);
  const days: Day[] = [];

  /* Walk forward until SLOT_DAYS days actually have something to offer,
     rather than looking at exactly SLOT_DAYS calendar days. Reading this at
     ten at night, today is already spent — counting it would quietly leave
     her two days to choose from instead of three. The cap keeps a
     misconfigured window from spinning forever. */
  for (let offset = 0; offset < SLOT_DAYS + 4 && days.length < SLOT_DAYS; offset++) {
    /* Step the Phoenix calendar date, not the reader's. */
    const base = new Date(Date.UTC(y, m - 1, d + offset));
    const by = base.getUTCFullYear();
    const bm = base.getUTCMonth() + 1;
    const bd = base.getUTCDate();

    const slots: Slot[] = [];
    for (const window of SLOT_WINDOWS) {
      let cursor = phoenixInstant(by, bm, bd, window.from);
      const end = phoenixInstant(by, bm, bd, window.to);
      while (cursor.getTime() <= end.getTime()) {
        if (cursor.getTime() >= earliest) {
          slots.push({ start: new Date(cursor), key: cursor.toISOString() });
        }
        cursor = new Date(cursor.getTime() + SLOT_MINUTES * 60_000);
      }
    }

    if (!slots.length) continue;

    /* Labelled in her timezone, since that is the column she reads. */
    const first = slots[0].start;
    const weekday = first.toLocaleDateString(undefined, { weekday: "long" });
    const sub = first.toLocaleDateString(undefined, { month: "short", day: "numeric" });

    days.push({
      key: `${by}-${bm}-${bd}`,
      label: offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : weekday,
      sub,
      slots,
    });
  }

  return days;
}

export default function SlotPicker() {
  const name = useGuestName();
  const [days, setDays] = useState<Day[] | null>(null);
  const [dayIndex, setDayIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);

  useEffect(() => {
    setDays(buildDays(new Date()));
  }, []);

  const viewerZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return "";
    }
  }, []);

  /* Phoenix and the reader may be in the same place, in which case saying so
     twice is noise. */
  const sameZone = viewerZone === HOST_TIME_ZONE;

  const day = days?.[dayIndex];
  const chosenSlot = day?.slots.find((s) => s.key === chosen) ?? null;

  const fmtViewer = (date: Date) =>
    date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  const fmtHost = (date: Date) =>
    date.toLocaleTimeString("en-US", {
      timeZone: HOST_TIME_ZONE,
      hour: "numeric",
      minute: "2-digit",
    });

  const smsHref = useMemo(() => {
    if (!chosenSlot) return null;
    const date = chosenSlot.start;
    const dayName = date.toLocaleDateString("en-US", {
      timeZone: HOST_TIME_ZONE,
      weekday: "long",
      month: "long",
      day: "numeric",
    });

    const who = name ? `${name} here.` : "Hi Heran.";
    const hostPart = `${dayName} at ${fmtHost(date)} ${HOST_TZ_LABEL}`;
    const minePart = sameZone ? "" : ` (${fmtViewer(date)} my time)`;

    const body = `${who} I read your biodata — could we do a 30-minute call on ${hostPart}${minePart}?`;

    /* `?&body=` is the form both iOS and Android accept. */
    return `${CONTACT.smsHref}?&body=${encodeURIComponent(body)}`;
  }, [chosenSlot, name, sameZone]);

  /* Nothing until the clock has been read — the buttons above still work. */
  if (!days) return null;

  if (!days.length) {
    return (
      <div className="mp-slots">
        <p className="mp-slots-heading">{SLOTS_HEADING}</p>
        <p className="mp-slots-empty">{SLOTS_EMPTY}</p>
      </div>
    );
  }

  return (
    <div className="mp-slots">
      <p className="mp-slots-heading">{SLOTS_HEADING}</p>
      <p className="mp-slots-intro">{SLOTS_INTRO}</p>

      <div className="mp-slots-days" role="tablist" aria-label="Choose a day">
        {days.map((d, i) => (
          <button
            key={d.key}
            type="button"
            role="tab"
            aria-selected={i === dayIndex}
            className={`mp-slots-day${i === dayIndex ? " is-on" : ""}`}
            onClick={() => {
              setDayIndex(i);
              setChosen(null);
            }}
          >
            <span className="mp-slots-day-label">{d.label}</span>
            <span className="mp-slots-day-sub">{d.sub}</span>
          </button>
        ))}
      </div>

      <div className="mp-slots-grid" role="group" aria-label="Choose a time">
        {day?.slots.map((slot) => {
          const on = slot.key === chosen;
          return (
            <button
              key={slot.key}
              type="button"
              aria-pressed={on}
              className={`mp-slot${on ? " is-on" : ""}`}
              onClick={() => setChosen(on ? null : slot.key)}
            >
              {fmtViewer(slot.start)}
            </button>
          );
        })}
      </div>

      {!sameZone && viewerZone && (
        <p className="mp-slots-zone">
          Times in your timezone. Heran is on {HOST_TZ_LABEL}.
        </p>
      )}

      {/* The live region announces the choice, so the confirmation is not
          only a visual state change. */}
      <div className="mp-slots-confirm" aria-live="polite">
        {chosenSlot ? (
          <>
            <p className="mp-slots-chosen">
              {day?.label}, {day?.sub} at {fmtViewer(chosenSlot.start)}
              {!sameZone && (
                <span className="mp-slots-chosen-host">
                  {" "}
                  — {fmtHost(chosenSlot.start)} for him
                </span>
              )}
            </p>
            <a className="mp-btn mp-btn-solid mp-slots-send" href={smsHref ?? undefined}>
              {SLOTS_CONFIRM}
            </a>
          </>
        ) : (
          <p className="mp-slots-hint">Pick a time and I&rsquo;ll write the text for you.</p>
        )}
      </div>
    </div>
  );
}
