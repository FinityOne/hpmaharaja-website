"use client";

import { useEffect, useMemo, useState } from "react";

import {
  PUBLIC_CONTACT,
  HOST_TIME_ZONE,
  HOST_UTC_OFFSET_HOURS,
  SLOTS_EMPTY,
  SLOTS_HEADING,
  SLOTS_INTRO,
  SLOT_DAYS,
  SLOT_LEAD_HOURS,
  SLOT_MINUTES,
  SLOT_WINDOWS,
  TEMPLATE_COPIED,
  TEMPLATE_COPY,
  TEMPLATE_EMAIL,
  TEMPLATE_FIELDS,
  TEMPLATE_HEADING,
  TEMPLATE_PREVIEW_LABEL,
  TEMPLATE_PRIVACY,
  TEMPLATE_SEND,
  TIME_ZONES,
  TZ_LABEL,
} from "@/lib/marriage";
import useGuestName from "./useGuestName";

/**
 * Pick a thirty-minute slot, fill in four boxes, and send the text.
 *
 * WHAT THIS IS, AND IS NOT
 * ------------------------
 * There is no backend and no calendar, so this books nothing — it cannot
 * hold a time or stop two people proposing the same one. What it removes is
 * the hard part of a cold first message: deciding when, working out the
 * timezone, and knowing what to say. She chooses, fills in her name, and
 * her own messaging app opens with the whole thing written.
 *
 * The copy stays honest about that: the button says "Text me to confirm",
 * never "Book".
 *
 * WHY THE MESSAGE IS SHOWN BEFORE IT IS SENT
 * ------------------------------------------
 * She is about to text a stranger. A button that silently composes
 * something on her behalf is the kind of thing people back out of, so the
 * exact text sits on screen, in full, before she touches anything.
 *
 * TIME ZONES
 * ----------
 * Her zone is detected but never assumed — it is a select she can change,
 * because detection is wrong often enough (travelling, a VPN, a laptop set
 * up years ago in another country) and a mistake here wastes a real
 * evening. Slots are Phoenix wall-clock hours turned into absolute
 * instants, shown in whichever zone she picks, and the message names both
 * with their abbreviations so neither person has to do arithmetic.
 *
 * Arizona keeps no daylight saving, so Phoenix is a fixed UTC-7 and the
 * anchoring is plain arithmetic rather than a dependency.
 *
 * Everything is computed after mount, since it depends on her clock. Until
 * then — and permanently without JavaScript — the Call and Text buttons
 * above this are untouched and remain the way through.
 */

type Slot = { start: Date; key: string };
type Day = { key: string; label: string; sub: string; slots: Slot[] };

/** The Y/M/D it currently is in Phoenix, wherever the reader happens to be. */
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

/** A Phoenix wall-clock time on a Phoenix date, as an absolute instant. */
function phoenixInstant(y: number, m: number, d: number, hhmm: string): Date {
  const [hh, mm] = hhmm.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh - HOST_UTC_OFFSET_HOURS, mm));
}

function buildDays(now: Date, zone: string): Day[] {
  const earliest = now.getTime() + SLOT_LEAD_HOURS * 3600_000;
  const { y, m, d } = phoenixToday(now);
  const days: Day[] = [];

  /* Walk forward until SLOT_DAYS days actually have something to offer.
     Counting calendar days instead would quietly leave her two choices
     when she reads this at ten at night and today is already spent. */
  for (let offset = 0; offset < SLOT_DAYS + 4 && days.length < SLOT_DAYS; offset++) {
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

    const first = slots[0].start;
    days.push({
      key: `${by}-${bm}-${bd}`,
      label: offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : fmt(first, zone, { weekday: "long" }),
      sub: fmt(first, zone, { month: "short", day: "numeric" }),
      slots,
    });
  }

  return days;
}

function fmt(date: Date, zone: string, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { timeZone: zone, ...opts }).format(date);
}

function zoneName(date: Date, zone: string, style: "short" | "shortGeneric") {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    timeZoneName: style,
  }).formatToParts(date);
  return parts.find((p) => p.type === "timeZoneName")?.value ?? "";
}

/**
 * What to call a timezone in the message.
 *
 * "EST" and "MST" are real abbreviations people recognise. Much of the
 * world has none, and `short` falls back to a raw offset — "7:30 AM
 * GMT+5:30" is correct but reads like a flight booking. Where that
 * happens, the generic name is friendlier and just as unambiguous:
 * "7:30 AM India Time".
 */
function abbrev(date: Date, zone: string) {
  const short = zoneName(date, zone, "short");
  if (short.startsWith("GMT+") || short.startsWith("GMT-")) {
    return zoneName(date, zone, "shortGeneric") || short;
  }
  return short;
}

export default function SlotPicker() {
  const guest = useGuestName();

  const [days, setDays] = useState<Day[] | null>(null);
  const [zone, setZone] = useState<string>(HOST_TIME_ZONE);
  const [zoneOptions, setZoneOptions] = useState(TIME_ZONES);
  const [dayIndex, setDayIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [intro, setIntro] = useState("");
  const [note, setNote] = useState("");

  /* Read the clock and the zone once mounted. */
  useEffect(() => {
    let detected = HOST_TIME_ZONE;
    try {
      detected = Intl.DateTimeFormat().resolvedOptions().timeZone || HOST_TIME_ZONE;
    } catch {
      /* Fall back to his zone; she can change it. */
    }
    if (!TIME_ZONES.some((t) => t.id === detected)) {
      setZoneOptions([{ id: detected, label: `${detected} (detected)` }, ...TIME_ZONES]);
    }
    setZone(detected);
    setDays(buildDays(new Date(), detected));
  }, []);

  /* A personalised link already knows who she is. */
  useEffect(() => {
    if (guest) setName((current) => current || guest);
  }, [guest]);

  useEffect(() => setCopied(false), [chosen, name, city, intro, note, zone]);

  const day = days?.[dayIndex];
  const slot = day?.slots.find((s) => s.key === chosen) ?? null;
  const sameZone = zone === HOST_TIME_ZONE;

  const message = useMemo(() => {
    if (!slot) return "";
    const d = slot.start;

    const when = fmt(d, HOST_TIME_ZONE, {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
    const his = `${fmt(d, HOST_TIME_ZONE, { hour: "numeric", minute: "2-digit" })} ${abbrev(d, HOST_TIME_ZONE)}`;
    const hers = `${fmt(d, zone, { hour: "numeric", minute: "2-digit" })} ${abbrev(d, zone)}`;

    /* Every part is optional except the ask. An unfilled box has to vanish
       rather than leave a seam — the first draft of this produced "This is
       Hi." when the name was blank, said "biodata" twice whenever someone
       had introduced them, and joined the two times with a dash that read
       as a sentence break. */
    const from = city.trim() ? ` from ${city.trim()}` : "";
    const identity = name.trim() ? ` This is ${name.trim()}${from}.` : "";
    const byLine = intro.trim() ? ` ${intro.trim()} passed on your biodata.` : "";
    const times = sameZone ? his : `${his} (${hers} for me)`;
    const tail = note.trim() ? ` ${note.trim()}` : "";

    return (
      `Jai Shree Krishna, Heran.${identity}${byLine}` +
      ` I'd love to take you up on the 30-minute call.` +
      ` Does ${when} at ${times} work?${tail}`
    );
  }, [slot, zone, sameZone, name, city, intro, note]);

  const smsHref = message
    ? `${PUBLIC_CONTACT.smsHref}?&body=${encodeURIComponent(message)}`
    : undefined;

  const mailHref = message
    ? `mailto:${PUBLIC_CONTACT.email}?subject=${encodeURIComponent(
        "A 30-minute call",
      )}&body=${encodeURIComponent(message)}`
    : undefined;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      /* Clipboard refused (insecure context, or denied). The text is on
         screen and selectable, which is the fallback. */
    }
  };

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

      {/* Zone first: it decides what every time below means. */}
      <label className="mp-field mp-field-zone">
        <span className="mp-field-label">{TZ_LABEL}</span>
        <select
          className="mp-field-input"
          value={zone}
          onChange={(e) => {
            setZone(e.target.value);
            setChosen(null);
            setDays(buildDays(new Date(), e.target.value));
          }}
        >
          {zoneOptions.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </label>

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
        {day?.slots.map((s) => {
          const on = s.key === chosen;
          /* Reasonable in Phoenix is not reasonable everywhere: his evening
             window lands after midnight in London, and his midday one lands
             before dawn in India. Those slots stay selectable — she might
             be travelling, or awake anyway — but they are visibly dimmed so
             a grid of 1am options does not read as a mistake. */
          const hour = Number(fmt(s.start, zone, { hour: "2-digit", hour12: false }));
          const unsociable = hour < 7 || hour >= 23;
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={on}
              className={`mp-slot${on ? " is-on" : ""}${unsociable ? " is-late" : ""}`}
              title={unsociable ? "A late one where you are" : undefined}
              onClick={() => setChosen(on ? null : s.key)}
            >
              {fmt(s.start, zone, { hour: "numeric", minute: "2-digit" })}
            </button>
          );
        })}
      </div>

      {!sameZone && slot && (
        <p className="mp-slots-zone">
          That&rsquo;s {fmt(slot.start, HOST_TIME_ZONE, { hour: "numeric", minute: "2-digit" })}{" "}
          {abbrev(slot.start, HOST_TIME_ZONE)} for Heran in Phoenix.
        </p>
      )}

      {!slot ? (
        <p className="mp-slots-hint">Pick a time and I&rsquo;ll write the message for you.</p>
      ) : (
        <div className="mp-template">
          <p className="mp-template-heading">{TEMPLATE_HEADING}</p>

          <div className="mp-template-fields">
            <label className="mp-field">
              <span className="mp-field-label">{TEMPLATE_FIELDS.nameLabel}</span>
              <input
                className="mp-field-input"
                type="text"
                autoComplete="given-name"
                value={name}
                placeholder={TEMPLATE_FIELDS.namePlaceholder}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="mp-field">
              <span className="mp-field-label">{TEMPLATE_FIELDS.cityLabel}</span>
              <input
                className="mp-field-input"
                type="text"
                value={city}
                placeholder={TEMPLATE_FIELDS.cityPlaceholder}
                onChange={(e) => setCity(e.target.value)}
              />
            </label>

            <label className="mp-field">
              <span className="mp-field-label">{TEMPLATE_FIELDS.introLabel}</span>
              <input
                className="mp-field-input"
                type="text"
                value={intro}
                placeholder={TEMPLATE_FIELDS.introPlaceholder}
                onChange={(e) => setIntro(e.target.value)}
              />
            </label>

            <label className="mp-field">
              <span className="mp-field-label">{TEMPLATE_FIELDS.noteLabel}</span>
              <input
                className="mp-field-input"
                type="text"
                value={note}
                placeholder={TEMPLATE_FIELDS.notePlaceholder}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          </div>

          {/* She is about to text a stranger; she gets to read it first. */}
          <p className="mp-field-label mp-preview-label">{TEMPLATE_PREVIEW_LABEL}</p>
          <p className="mp-preview" aria-live="polite">
            {message}
          </p>

          <div className="mp-template-actions">
            <a className="mp-btn mp-btn-solid mp-slots-send" href={smsHref}>
              {TEMPLATE_SEND}
            </a>
            <button type="button" className="mp-btn mp-btn-ghost" onClick={copy}>
              {copied ? TEMPLATE_COPIED : TEMPLATE_COPY}
            </button>
          </div>

          <p className="mp-template-alt">
            On a laptop?{" "}
            <a href={mailHref}>{TEMPLATE_EMAIL}</a>
          </p>

          <p className="mp-template-privacy">{TEMPLATE_PRIVACY}</p>
        </div>
      )}
    </div>
  );
}
