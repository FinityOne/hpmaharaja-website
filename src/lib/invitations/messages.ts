import type { MessageLength, Tone } from "./types";

/**
 * The message composer.
 *
 * EDITING NOTE
 * ------------
 * Every sentence Heran might send lives in this file. Changing how the drafts
 * read is a matter of editing the strings below; the composer UI renders
 * whatever comes back and needs no changes.
 *
 * WHY TEMPLATES AND NOT AN LLM
 * ----------------------------
 * There is no AI integration on this site to reuse, and this is the one piece
 * of the system where a template is arguably the better answer anyway: the
 * drafts have to sound like Heran rather than like a model's idea of a
 * marriage introduction, and he is going to edit them before sending in any
 * case. Everything here is deterministic — same inputs, same draft — and
 * `variant` rotates between phrasings so "Regenerate" gives something
 * genuinely different rather than reshuffling the same clause.
 *
 * If an AI integration is added later, the seam is `composeMessage()`: give it
 * the same signature, keep these templates as the fallback for when the API is
 * slow or down, and nothing above it changes.
 *
 * WHAT IT WILL NOT DO
 * -------------------
 * Nothing in this module sends anything. It returns a string. Copying it into
 * Instagram or WhatsApp is a thing Heran does with his own thumbs, which is
 * both the explicit requirement and the only version of this that is honest to
 * the person receiving it.
 */

export type ComposeInput = {
  firstName: string | null;
  /** Where the message will be sent — "Instagram", "WhatsApp", "email". */
  platform: string | null;
  /** How the introduction came about, in Heran's words. */
  context: string | null;
  tone: Tone;
  /**
   * Something she has said publicly or volunteered. Phrased as a noun — "the
   * Himalayas trek", "classical dance", "her bakery".
   */
  sharedInterest: string | null;
  link: string;
  length: MessageLength;
  /** Rotates phrasing. "Regenerate" increments it. */
  variant?: number;
};

/** Picks the `variant`-th item, wrapping around. */
function pick<T>(options: T[], variant: number): T {
  return options[((variant % options.length) + options.length) % options.length];
}

/* ------------------------------------------------------------- greetings */

function greeting(tone: Tone, name: string | null, variant: number): string {
  const you = name ?? "there";

  const byTone: Record<Tone, string[]> = {
    warm: [`Hi ${you},`, `Hey ${you},`, `Hello ${you},`],
    confident: [`Hi ${you},`, `${you} —`, `Hello ${you},`],
    traditional: [
      `Jai Shree Krishna, ${you}.`,
      `Namaste ${you},`,
      `Jai Shree Krishna ${you},`,
    ],
    family: [`Jai Shree Krishna, ${you}.`, `Hello ${you},`, `Namaste ${you},`],
    light: [`Hi ${you}!`, `Hey ${you},`, `Hi ${you} —`],
  };

  return pick(byTone[tone], variant);
}

/* ---------------------------------------------------------- introduction */

function introduction(tone: Tone, variant: number): string {
  const byTone: Record<Tone, string[]> = {
    warm: [
      "I'm Heran — I know a message out of nowhere is a slightly strange thing to receive, so I'll keep it short.",
      "My name is Heran. I'd rather introduce myself properly than leave you guessing who this is.",
      "I'm Heran. Rather than open with something clever, I thought I'd just be straightforward.",
    ],
    confident: [
      "My name is Heran Patel. I'm writing because I'd genuinely like to get to know you, and I'd rather say so plainly than hint at it.",
      "I'm Heran Patel. I'll be direct: I think there's something here worth exploring, and I'd like to find out properly.",
      "My name is Heran Patel, and I'm reaching out with intent rather than curiosity.",
    ],
    traditional: [
      "My name is Heran Patel. I am writing to introduce myself respectfully, with marriage in mind.",
      "My name is Heran Patel. I hope you will forgive an unannounced message — I wanted to introduce myself properly rather than through hints.",
      "My name is Heran Patel. I am writing in the hope of an introduction, and with every respect for your time and your family's.",
    ],
    family: [
      "My name is Heran Patel. My family and I are looking for the right match, and I wanted to introduce myself to you directly rather than only through others.",
      "My name is Heran Patel. I come from a Gujarati Patel family, and I am writing with a proper introduction in mind.",
      "My name is Heran Patel. I thought it best to introduce myself and my family openly rather than leave it all to the middleman.",
    ],
    light: [
      "I'm Heran — and yes, this is one of those messages. I promise it gets better.",
      "I'm Heran. This is the part where I try to write something charming and settle for honest instead.",
      "I'm Heran. Unsolicited introduction incoming, but a sincere one.",
    ],
  };

  return pick(byTone[tone], variant);
}

/* --------------------------------------------------------------- context */

function contextLine(tone: Tone, context: string | null, variant: number): string | null {
  if (!context) return null;

  const templates: Record<Tone, string[]> = {
    warm: [`We were introduced through ${context}.`, `${context} mentioned you to me.`],
    confident: [`${context} put us in touch.`, `We came to each other through ${context}.`],
    traditional: [
      `Our families were introduced through ${context}.`,
      `${context} was kind enough to suggest the introduction.`,
    ],
    family: [
      `${context} suggested we should speak, and my family agreed.`,
      `The introduction came through ${context}.`,
    ],
    light: [`Blame ${context} — they suggested it.`, `${context} is responsible for this.`],
  };

  return pick(templates[tone], variant);
}

function interestLine(
  tone: Tone,
  sharedInterest: string | null,
  variant: number,
): string | null {
  if (!sharedInterest) return null;

  const templates: Record<Tone, string[]> = {
    warm: [
      `I noticed ${sharedInterest} — that's something I care about too, and it's part of why I wanted to write.`,
      `${sharedInterest} caught my attention, mostly because it's close to something I love as well.`,
    ],
    confident: [
      `${sharedInterest} is what made me want to write rather than scroll past.`,
      `We seem to share ${sharedInterest}, which is a better starting point than most.`,
    ],
    traditional: [
      `I understand we share an interest in ${sharedInterest}, which I was glad to learn.`,
      `It was a pleasure to learn of your interest in ${sharedInterest} — one I share.`,
    ],
    family: [
      `I was glad to hear about ${sharedInterest} — it is something my family values too.`,
      `${sharedInterest} is something we have in common, which I took as a good sign.`,
    ],
    light: [
      `Also, ${sharedInterest} — I'm going to need to hear more about that.`,
      `${sharedInterest} is the detail that got me, in case you were wondering.`,
    ],
  };

  return pick(templates[tone], variant);
}

/* ------------------------------------------------------------------- ask */

function ask(tone: Tone, variant: number): string {
  const byTone: Record<Tone, string[]> = {
    warm: [
      "I put together a page about who I am, what I value and the kind of life I'm hoping to build — it's a lot more honest than a biodata PDF.",
      "Instead of listing facts at you, I made a page that actually explains me — what I do, where I come from, and what I'm looking for.",
    ],
    confident: [
      "Rather than ask you to take my word for any of it, here is a page with the whole picture — my work, my family, and what I want out of a marriage.",
      "I'd rather you judge for yourself, so here is everything: who I am, what I value, and who this isn't for.",
    ],
    traditional: [
      "I have prepared a page with my introduction, my family details and my background, which you and your family are most welcome to read.",
      "Please find my full introduction below — my background, my family and my intentions, set out openly for you and your parents to read.",
    ],
    family: [
      "I have written everything down in one place — my family, my work and my intentions — so that your parents can read it alongside you.",
      "Here is my full introduction, written so that your family can read it as easily as you can.",
    ],
    light: [
      "I made a whole page about myself, which sounds vain until you see that it includes a list of people I'm definitely not right for.",
      "There is an entire page about me, compatibility quiz included. I don't make the rules.",
    ],
  };

  return pick(byTone[tone], variant);
}

function closing(tone: Tone, variant: number): string {
  const byTone: Record<Tone, string[]> = {
    warm: [
      "No pressure at all — if it's not for you, I'll completely understand. If it is, I'd love to talk.",
      "Read it whenever suits you. If you'd rather not, that's genuinely fine — and if you would, I'd like that.",
    ],
    confident: [
      "If it resonates, tell me and we'll talk properly. If it doesn't, a simple no is more than fine.",
      "Have a look, and let me know either way. I'd rather a clear no than a polite silence.",
    ],
    traditional: [
      "If you and your family find it suitable, I would be glad to speak further. If not, I wish you every happiness.",
      "Should you wish to take it forward, I am happy to speak with you and your family. Either way, thank you for your time.",
    ],
    family: [
      "If your family would like to speak with mine, I would welcome that. If not, no offence taken at all.",
      "My parents are happy to speak with yours whenever it suits. And if this isn't the right match, I wish you well sincerely.",
    ],
    light: [
      "Zero pressure. Worst case you've lost two minutes and gained a mild story.",
      "If it's a no, no hard feelings — I'll survive. If it's a yes, even better.",
    ],
  };

  return pick(byTone[tone], variant);
}

function signoff(tone: Tone): string {
  if (tone === "traditional" || tone === "family") return "With respect,\nHeran";
  return "— Heran";
}

/* -------------------------------------------------------------- assembly */

/**
 * Builds a draft.
 *
 * Length controls which parts survive rather than padding a short message out
 * to a long one:
 *
 *   short   greeting, one line of why, the link
 *   medium  + the introduction and whichever of context/interest was given
 *   long    + the closing and a signoff
 */
export function composeMessage(input: ComposeInput): string {
  const variant = input.variant ?? 0;
  const { tone, length } = input;

  const parts: (string | null)[] = [];

  parts.push(greeting(tone, input.firstName, variant));

  if (length === "short") {
    /* One compact block: who, why, link. A DM that scrolls is a DM nobody
       finishes. */
    const why =
      interestLine(tone, input.sharedInterest, variant) ??
      contextLine(tone, input.context, variant) ??
      introduction(tone, variant);

    parts.push(`I'm Heran. ${stripLeadingName(why)}`);
    parts.push(input.link);
    parts.push(signoff(tone));
  } else {
    parts.push(introduction(tone, variant));
    parts.push(contextLine(tone, input.context, variant));
    parts.push(interestLine(tone, input.sharedInterest, variant));
    parts.push(ask(tone, variant));
    parts.push(input.link);

    if (length === "long") {
      parts.push(closing(tone, variant));
    }

    parts.push(signoff(tone));
  }

  return parts
    .filter((part): part is string => Boolean(part && part.trim()))
    .join("\n\n")
    .trim();
}

/**
 * The short form opens "I'm Heran." itself, so a `why` line that also starts
 * by introducing him would read as a stammer.
 */
function stripLeadingName(line: string): string {
  return line
    .replace(/^(My name is Heran Patel|My name is Heran|I'm Heran)[.,—-]?\s*/i, "")
    .replace(/^./, (char) => char.toLocaleUpperCase());
}

/** Character count, so the composer can warn before a DM limit bites. */
export const PLATFORM_LIMITS: Record<string, number> = {
  Instagram: 1000,
  WhatsApp: 4096,
  Facebook: 2000,
};
