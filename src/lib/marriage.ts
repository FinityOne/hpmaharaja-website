/**
 * Content for /marriage — the interactive biodata.
 *
 * EDITING NOTE
 * ------------
 * Everything the page says lives in this file. The page and its components
 * render these lists and need no changes to add, remove or reword an entry.
 *
 * The source of truth is Heran's 2026 biodata
 * ("Heran Patel 1996 Biodata 2026.png"). Facts here — family names,
 * cho-gaam, citizenship, the 50K figure — came from that document. Do not
 * invent new facts about his family, career or history: ask Heran.
 *
 * Tone, by contrast, is deliberate. The reader is almost always a woman
 * reading on a phone, often with her parents reading over her shoulder
 * afterwards. Copy is written to be warm, specific and honest — and the
 * "not a fit" list is meant to genuinely filter, not to hedge.
 *
 * PRIVACY
 * -------
 * The page is noindex/nofollow, but it is still reachable by anyone holding
 * the link, so the sensitive half of a biodata is kept out of it: see
 * PUBLIC_BIODATA versus PRIVATE_BIODATA near the bottom of this file, and
 * PUBLIC_FAMILY versus FAMILY. Only the invite-gated /marriage/invite route
 * renders the private half.
 */

import { CONTACT_EMAIL } from "@/lib/seo";

/* ---------------------------------------------------------------- identity */

/** ISO birth date. Age is derived from it so the page never goes stale. */
export const BIRTH_DATE = "1996-04-25";

export const BIRTH_TIME = "10:28 AM";

/**
 * Age in whole years at `on` (defaults to today). The page sets
 * `revalidate = 86400`, so the rendered number turns over within a day of
 * his birthday rather than being hard-coded and quietly going wrong.
 */
export function ageOn(on: Date = new Date()): number {
  const [year, month, day] = BIRTH_DATE.split("-").map(Number);
  let age = on.getFullYear() - year;
  const hadBirthday =
    on.getMonth() + 1 > month || (on.getMonth() + 1 === month && on.getDate() >= day);
  if (!hadBirthday) age -= 1;
  return age;
}

/**
 * Heran's direct lines. The phone number and the personal inbox here are
 * treated as private: they render as text only behind the invite, in
 * `PRIVATE_BIODATA`.
 *
 * `phoneHref` and `smsHref` are the exception, and deliberately so. Calling
 * and texting is what this whole page is for, the number is already public
 * on /contact and in the sitewide JSON-LD, and a "Call" button that opens
 * nothing would be theatre rather than privacy.
 */
export const CONTACT = {
  phone: "(949) 903-9366",
  phoneHref: "tel:+19499039366",
  smsHref: "sms:+19499039366",
  email: "heran1008@gmail.com",
  instagram: "@heran.patel",
  instagramHref: "https://instagram.com/heran.patel",
} as const;

/**
 * What a public visitor's email actually goes to.
 *
 * The same address the rest of the site publishes, rather than the personal
 * inbox above — so the public page can offer a working "email me" link
 * without putting a private address into HTML that anyone can scrape.
 */
export const PUBLIC_CONTACT = {
  email: CONTACT_EMAIL,
  phoneHref: CONTACT.phoneHref,
  smsHref: CONTACT.smsHref,
  instagram: CONTACT.instagram,
  instagramHref: CONTACT.instagramHref,
} as const;

/* ------------------------------------------------------------------- hero */

/**
 * The hero's one headline. It leads with what the page is for — building a
 * life with someone — rather than with his name, which the portrait and the
 * signature underneath already carry.
 */
export const HERO_HEADLINE = "Looking to build a beautiful life, together.";

export const HERO_SUPPORT =
  "I believe the best things in life are built together — a loving family, meaningful experiences, shared values and a home filled with happiness.";

export const HERO_PRIMARY_CTA = "Let's Get to Know Each Other";
export const HERO_SECONDARY_CTA = "Discover My Story";

/** Rotated under his name in the hero, one line at a time. */
export const HERO_LINES = [
  "Founder. Builder. Adventurer.",
  "Gujarati, grounded, and still curious.",
  "Looking for my Radha.",
  "Pure veg. Six feet. One phone call away.",
];

export const HERO_PHOTO = {
  src: "/images/marriage/portrait-garden.jpg",
  alt: "Heran Patel in a charcoal suit and pink tie, standing in a garden under a blue hydrangea arch at golden hour",
};

/* ------------------------------------------------------------ quick facts */

export type QuickFact = {
  label: string;
  value: string;
  /** Sits under the value, always visible — not hidden behind a tap. */
  note?: string;
  /** Revealed when the card is tapped. Keep it to one warm sentence. */
  detail: string;
};

/**
 * A function rather than a constant, because the first card carries his age
 * and an age written down is wrong within a year. It is derived from
 * BIRTH_DATE at render, and the page sets `revalidate = 86400`, so the
 * number turns over within a day of his birthday on its own.
 *
 * The age sits beside the date rather than replacing it: a biodata is read
 * by her and then by her parents, and the two of them want different things
 * from that line — "is he my age" and "what is his exact date of birth".
 */
export function quickFacts(on: Date = new Date()): QuickFact[] {
  const age = ageOn(on);

  return [
    {
      label: "Born",
      value: "April 1996",
      note: `${age} years old`,
      /* The day and the time of birth are deliberately not here: this page
         is reachable by anyone, and an exact birth date is the one line of a
         biodata worth keeping off it. Both live in PRIVATE_BIODATA and
         render only behind the invite. */
      detail:
        "In London, U.K. — my mum still tells the story better than I do. The exact date and time are in the detailed biodata.",
    },
    {
      label: "Height",
      value: "6 ft",
      detail: "Tall enough that heels are never a problem. Wear them.",
    },
    {
      label: "Based in",
      value: "Phoenix, AZ",
      detail: "Sunshine, space, and a thirty-minute drive to a trailhead. I'd show you around.",
    },
    {
      label: "Diet",
      value: "Pure veg",
      detail: "Vegetarian, no eggs — always have been. A veg kitchen is home to me, not a rule.",
    },
    {
      label: "Status",
      value: "British citizen",
      detail: "British citizen (U.K.) with a U.S. Green Card. Paperwork is sorted, both sides.",
    },
    {
      label: "Community",
      value: "Gujarati · Patel",
      detail: "Raised in it, still living it — not just at weddings and Navratri.",
    },
  ];
}

/* ------------------------------------------------------------------ about */

export const ABOUT_GREETING = "Jai Shree Krishna.";

/**
 * Rendered as a letter rather than a bio block. Each string is a paragraph.
 */
export const ABOUT_LETTER = [
  "I'm a modern, ambitious, culturally grounded Gujarati who believes in living with purpose. I love building meaningful things, bringing people together, exploring new places, and making memories with family and friends.",
  "Whether it's a spontaneous adventure or a cozy night in with good food, I think life's best moments are the shared ones. I've built a life I'm proud of — now I'd like someone to build the rest of it with.",
  "I'm not looking for a résumé match. I'm looking for my best friend.",
];

export const ABOUT_SIGNOFF = "— Heran";

/* ---------------------------------------------------------------- gallery */

/** Gallery category ids. Every `Shot` carries exactly one. */
export type ShotCategory = "everyday" | "culture" | "travel" | "work" | "stillness";

export type Shot = {
  src: string;
  alt: string;
  caption: string;
  /** Small mono tag printed over the photo. */
  tag: string;
  category: ShotCategory;
  /**
   * Landscape frames are marked so the grid can give them two columns
   * instead of cropping a crowd shot down to a sliver.
   */
  wide?: boolean;
};

/**
 * The filter chips above the gallery, in display order.
 *
 * Deliberately shorter than the full list of categories one might want:
 * there are no family, wedding or temple photographs in this repository,
 * and a category with nothing honest behind it is worse than no category.
 * Add photos to `GALLERY` under a new id and the chip appears on its own.
 */
export const GALLERY_CATEGORIES: { id: ShotCategory | "all"; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "everyday", label: "Everyday life" },
  { id: "culture", label: "Garba & Navratri" },
  { id: "travel", label: "Travel" },
  { id: "work", label: "Building things" },
  { id: "stillness", label: "Quiet moments" },
];

export const GALLERY: Shot[] = [
  {
    src: "/images/marriage/golf-casual.jpg",
    alt: "Heran Patel in a white shirt on a sunlit golf course lined with palm trees",
    caption: "Off the clock. Arizona mornings are undefeated.",
    tag: "Weekend",
    category: "everyday",
  },
  {
    src: "/images/marriage/stage-conference.jpg",
    alt: "Heran Patel in a blue suit holding a microphone on a conference stage",
    caption: "On stage talking about building things. Still get nervous. Still go up.",
    tag: "Work",
    category: "work",
  },
  {
    src: "/images/marriage/garba-arena.jpg",
    alt: "Heran Patel in a navy kurta and printed jacket on stage at a packed Garba night at UC Irvine, arms open to the crowd",
    caption: "A full arena at Navratri. This is the night I work all year for.",
    tag: "Navratri",
    category: "culture",
    wide: true,
  },
  {
    src: "/images/marriage/pier-sunset.jpg",
    alt: "Heran Patel in a magenta kurta and printed scarf on a beach at sunset with a pier behind him",
    caption: "Sunset, kurta, no agenda. I take the quiet seriously too.",
    tag: "Stillness",
    category: "stillness",
  },
  {
    src: "/images/marriage/city-street.jpg",
    alt: "Heran Patel in sunglasses and a white knit polo on a sunlit street in downtown New York",
    caption: "New city, no itinerary. My favorite kind of weekend.",
    tag: "Wandering",
    category: "travel",
  },
  {
    src: "/images/marriage/stage-garba.jpg",
    alt: "Heran Patel in a pink kurta and black jacket singing into a microphone on a colorful festival stage",
    caption: "Hosting. If you've been to a Rameelo night, you've heard this voice.",
    tag: "On the mic",
    category: "culture",
  },
  {
    src: "/images/marriage/arena-smile.jpg",
    alt: "Heran Patel smiling in a navy blazer and jeans at a packed arena concert",
    caption: "Somewhere in a crowd of thousands, grinning like it's the first one.",
    tag: "Live",
    category: "everyday",
    wide: true,
  },
  {
    src: "/images/marriage/selfie-night.jpg",
    alt: "Heran Patel smiling in a patterned shirt on a warm evening street lined with palm trees",
    caption: "A warm evening, nowhere in particular to be. Most nights look like this.",
    tag: "Evening",
    category: "everyday",
  },
];

/* ----------------------------------------------------------------- career */

export type Credential = {
  /** Rendered as a counting number when numeric. */
  figure: string;
  unit?: string;
  title: string;
  detail: string;
};

export const CREDENTIALS: Credential[] = [
  {
    figure: "50000",
    unit: "+",
    title: "People brought together",
    detail:
      "Across Garba and Raas nights in the USA through Rameelo, the ticketing platform I founded and run. Nine nights a year, a few thousand people at a time.",
  },
  {
    figure: "2",
    title: "Companies I run",
    detail:
      "Founder & CEO of Rameelo, and a real estate portfolio in Arizona that I built and manage myself.",
  },
  {
    figure: "1",
    title: "Day job I actually like",
    detail:
      "Director of Product Engineering at a fintech firm. I ship software for a living and I'm good at it.",
  },
];

export const EDUCATION = {
  degree: "B.S. Computer Science & Electrical Engineering",
  school: "University of California, Irvine",
};

export const SIDE_NOTE =
  "Part-time YouTuber and motivational creator, too — I write and speak about ambition, faith, and keeping your head straight while you chase things.";

/* ----------------------------------------------------------------- roots */

export type Stop = { place: string; period: string; note: string };

export const JOURNEY: Stop[] = [
  {
    place: "London, U.K.",
    period: "Born",
    note: "Where it started, and where half my accent went missing.",
  },
  {
    place: "Orange County, California",
    period: "Grew up",
    note: "Suburbs, a tight Gujarati community, and UC Irvine down the road.",
  },
  {
    place: "Phoenix, Arizona",
    period: "Now",
    note: "Built a life here on purpose. Happy to build the next one wherever it makes sense.",
  },
];

export type Relative = { role: string; name: string; note: string };

export const FAMILY: Relative[] = [
  {
    role: "Father",
    name: "Kamlesh Chimanbhai Patel",
    note: "Cho-gaam: Nadiad, Gujarat",
  },
  {
    role: "Mother",
    name: "Meena Shashikant Patel",
    note: "Cho-gaam: Karamsad, Gujarat",
  },
  {
    role: "Brother",
    name: "Arjun Patel",
    note: "Younger, and the funnier one",
  },
];

/**
 * The same three people, without their names.
 *
 * `FAMILY` carries the full names and is rendered only behind the invite;
 * the public profile uses this. The cho-gaam stays public on purpose — it is
 * the field a Gujarati family actually matches on, and it identifies two
 * villages rather than three people.
 */
export const PUBLIC_FAMILY: { role: string; detail: string }[] = [
  { role: "Father", detail: "Cho-gaam: Nadiad, Gujarat" },
  { role: "Mother", detail: "Cho-gaam: Karamsad, Gujarat" },
  { role: "Brother", detail: "Younger, and the funnier one" },
];

export const FAMILY_NOTE =
  "We're close. Sunday calls, loud dinners, everybody in everybody's business in the best way. You wouldn't be marrying into a quiet family — you'd be marrying into a warm one.";

/* --------------------------------------------------------------- hobbies */

export type Hobby = { name: string; icon: string; line: string };

export const HOBBIES: Hobby[] = [
  {
    name: "Fitness",
    icon: "dumbbell",
    line: "Gym most mornings. The ask isn't that you join me — it's a walk together after dinner.",
  },
  {
    name: "Travel",
    icon: "plane",
    line: "Passport stays ready. There's a list of places I've been saving to see with someone.",
  },
  {
    name: "Garba",
    icon: "sparkle",
    line: "Nine nights a year I live for. If you know your three-taali, we're going to be fine.",
  },
  {
    name: "Food",
    icon: "bowl",
    line: "Gujarati, pure veg, no eggs. Undhiyu in winter, khichdi after a long day.",
  },
  {
    name: "Outdoors",
    icon: "mountain",
    line: "Arizona sunrises from a trailhead, before the heat wakes up.",
  },
  {
    name: "Building",
    icon: "tools",
    line: "Real estate and construction. I like making things I can put my hand on.",
  },
];

/* ----------------------------------------------- compatibility calculator */

export const MATCH_INTRO =
  "Nine questions about you. The bar moves as you answer. Nothing is sent anywhere — this runs on your phone and vanishes when you close the tab.";

export type MatchOption = {
  label: string;
  /**
   * 0–100, how well this answer lines up with what Heran is actually looking
   * for. These are his weights, stated honestly rather than flattering every
   * answer: a 40 means "we'd have to talk about it", not "wrong".
   */
  score: number;
  /**
   * A hard line for him. Picking one doesn't lower the score so much as
   * change the verdict — the calculator says so plainly instead of quietly
   * averaging it away.
   */
  dealbreaker?: boolean;
};

export type MatchQuestion = {
  id: string;
  /** Short mono tag above the question. */
  topic: string;
  prompt: string;
  options: MatchOption[];
};

/**
 * Written as questions about *her*, not ratings of him, so every tap is an
 * honest answer. Order matters: the two hard ones come first, because if
 * they are dealbreakers she should find out in fifteen seconds.
 */
export const MATCH_QUESTIONS: MatchQuestion[] = [
  {
    id: "diet",
    topic: "The kitchen",
    prompt: "What does food look like in your home?",
    options: [
      { label: "I'm vegetarian myself", score: 100 },
      { label: "Not veg, but happy to keep a veg home", score: 85 },
      { label: "I eat meat but could keep it out of the house", score: 55 },
      { label: "I'd want meat cooked at home", score: 0, dealbreaker: true },
    ],
  },
  {
    id: "kids",
    topic: "Family of our own",
    prompt: "How do you feel about children?",
    options: [
      { label: "Yes — and fairly soon after marriage", score: 100 },
      { label: "Yes, in a few years", score: 70 },
      { label: "Probably, I'd want to see how we are first", score: 50 },
      { label: "I don't want children", score: 0, dealbreaker: true },
    ],
  },
  {
    id: "family",
    topic: "Parents",
    prompt: "How close do you want to be to both sets of parents?",
    options: [
      { label: "Very — family is the center of it all", score: 100 },
      { label: "Close, with our own space too", score: 85 },
      { label: "Warm but independent", score: 55 },
      { label: "I'd want real distance from them", score: 15, dealbreaker: true },
    ],
  },
  {
    id: "faith",
    topic: "Faith",
    prompt: "Where does spirituality sit in your life?",
    options: [
      { label: "It's part of my everyday", score: 100 },
      { label: "Important to me, quietly", score: 90 },
      { label: "Cultural more than spiritual", score: 65 },
      { label: "Not something I practice", score: 35 },
    ],
  },
  {
    id: "place",
    topic: "The map",
    prompt: "Where could you see us living?",
    options: [
      { label: "Phoenix works for me", score: 100 },
      { label: "I'd relocate for the right person", score: 90 },
      { label: "Somewhere in the middle — let's talk", score: 65 },
      { label: "He'd have to move to me, full stop", score: 30 },
    ],
  },
  {
    id: "ambition",
    topic: "The work",
    prompt: "How do you feel about an ambitious partner?",
    options: [
      { label: "Love it — I'm building something too", score: 100 },
      { label: "Great, as long as he comes home", score: 90 },
      { label: "I'd worry about being second to the work", score: 55 },
      { label: "I want a predictable nine-to-five husband", score: 30 },
    ],
  },
  {
    id: "conflict",
    topic: "Hard conversations",
    prompt: "When something's wrong between you two, what do you do?",
    options: [
      { label: "Say it that day, kindly", score: 100 },
      { label: "Take a night, then talk properly", score: 90 },
      { label: "Wait for him to notice and ask", score: 45 },
      { label: "Let it go and move on", score: 30 },
    ],
  },
  {
    id: "garba",
    topic: "Navratri",
    prompt: "It's the ninth night of Garba and he's running the event. You're…",
    options: [
      { label: "On the floor, three-taali, front row", score: 100 },
      { label: "Backstage helping him pull it off", score: 95 },
      { label: "There for an hour, then home happy", score: 75 },
      { label: "Honestly, not my scene at all", score: 40 },
    ],
  },
  {
    id: "weekend",
    topic: "A free Saturday",
    prompt: "Best version of a Saturday with no plans?",
    options: [
      { label: "Dinner with both families", score: 100 },
      { label: "Trail at sunrise, then nothing", score: 95 },
      { label: "Home, good food, a long film", score: 90 },
      { label: "Out with a big crowd until late", score: 60 },
    ],
  },
];

/** Verdict by compatibility percentage. Highest `min` at or below wins. */
export const MATCH_VERDICTS = [
  {
    min: 0,
    headline: "Let's find out",
    line: "Answer a few and watch it move.",
  },
  {
    min: 40,
    headline: "Probably not us",
    line: "There's real distance here — and knowing that now is worth something. No hard feelings at all.",
  },
  {
    min: 60,
    headline: "Worth a conversation",
    line: "Some genuine overlap and a few gaps. I'd rather talk through the gaps than guess at them.",
  },
  {
    min: 75,
    headline: "This is promising",
    line: "We line up on most of what I'd struggle to compromise on. I'd take this call gladly.",
  },
  {
    min: 87,
    headline: "Strong match",
    line: "This is close to exactly what I've been hoping to read. Please call me.",
  },
  {
    min: 96,
    headline: "Okay, wow",
    line: "I didn't really expect a score like this. Don't overthink it — scroll down and call.",
  },
];

/**
 * Shown instead of the usual verdict when she picks something that is a hard
 * line for him. Kindness is the point: the page should not pretend.
 */
export const MATCH_DEALBREAKER = {
  headline: "Here's where we'd part ways",
  line: "One of your answers is a hard line for me, and I'd rather say so now than six months in. I genuinely hope you find exactly what you're looking for — it just isn't going to be me.",
};

/* ------------------------------------------------------------ the filter */

export const LOOKING_FOR_LEAD =
  "I'm looking for the Radha to my Krishna — kind, vegetarian, family-oriented, and honest. Someone who values communication and spiritual growth, who's supportive and down to earth, and who's genuinely excited to start a family soon after marriage.";

export const GREEN_FLAGS = [
  "I'm home for dinner. Ambition has a shut-off valve and I know where mine is.",
  "You'll never have to guess where you stand with me. I say things plainly.",
  "My family will treat you like a daughter, not a guest.",
  "I take the stressful stuff — the paperwork, the logistics, the hard phone calls.",
  "I'll still be planning adventures for us at forty.",
  "Faith is a practice in my house, not a performance for other people.",
];

export const NOT_A_FIT = [
  "You'd want meat cooked at home. I'm pure veg, no eggs, and that part isn't changing.",
  "You don't want children, or you'd want to wait many years.",
  "You need a husband with a nine-to-five calendar. Some seasons of my year are loud.",
  "Navratri season is off-limits to you. September and October are sacred to me.",
  "You'd want me at a distance from my parents and brother.",
  "Phoenix — or meeting somewhere in the middle — is completely off the table.",
];

export const FILTER_NOTE =
  "None of that is a test. If one of them is a dealbreaker for you, that's genuinely good news for both of us — found out in two minutes instead of six months.";

/* --------------------------------------------------------------- promises */

export const PROMISES = [
  { title: "A partner, not a project", line: "You won't be managing me, and I won't be managing you." },
  { title: "Your work matters too", line: "Whatever you're building, it gets the same room mine does." },
  { title: "Open books", line: "Money, plans, worries — all on the table from early on." },
  { title: "Your people become mine", line: "I'll learn your family's names, stories and birthdays like my own." },
  { title: "I protect your peace", line: "The noise of my work stays my job to carry, not yours." },
  { title: "I keep choosing you", line: "The wedding is the start of the effort, not the end of it." },
];

/* --------------------------------------------------------------- timeline */

export type Phase = { label: string; window: string; note: string };

export const TIMELINE: Phase[] = [
  {
    label: "Get to know each other",
    window: "1–3 months",
    note: "Calls, visits, meeting the people who matter. No pressure, no performance.",
  },
  {
    label: "Engagement, if it feels right",
    window: "3–6 months",
    note: "Only if we both know. I'd never push someone into a yes.",
  },
  {
    label: "Marriage",
    window: "6–12 months",
    note: "Big, loud, Gujarati, and exactly as much of it as you want.",
  },
  {
    label: "Family",
    window: "When it feels right",
    note: "Ideally within a year or so of the wedding — but together, not on a schedule.",
  },
];

export const TIMELINE_NOTE =
  "That's my honest pace, not a contract. If yours is different, say so — I'd rather hear it than guess.";

/* --------------------------------------------------------------- approach */

export const APPROACH = [
  {
    step: "01",
    title: "Let's start with a phone call",
    line: "Not texting for three weeks. A real conversation — the best stories start there.",
  },
  {
    step: "02",
    title: "Then let's meet in person",
    line: "Coffee, dinner, or a small adventure. Distance isn't a dealbreaker — I'll make the trip.",
  },
];

export const FAMILIES_WELCOME =
  "Parents and family are welcome to reach out directly. I'd be glad to speak with them.";

/* ------------------------------------------------------- the welcome gate */

/**
 * Query parameters that carry her name, so Heran can send a personalized
 * link: /marriage?for=Priya. Both spellings work; `for` is the one to share.
 */
export const GUEST_PARAMS = ["for", "name"] as const;

/**
 * Cleans a name out of the URL before it is ever rendered.
 *
 * The value is attacker-controlled in the sense that anyone can edit the link
 * before forwarding it, so this is deliberately strict: letters (including
 * accented ones), spaces, hyphens and apostrophes, nothing else, capped at a
 * length a real first name fits in. React escapes markup on its own — the
 * risk being handled here is a shared link rewritten to put ugly text in
 * Heran's mouth, not script injection.
 *
 * Returns "" when nothing usable survives, which the page treats as "no name
 * given" and falls back to the ordinary, ungreeted version.
 */
export function sanitizeGuestName(raw: string | null | undefined): string {
  if (!raw) return "";

  const cleaned = raw
    /* \p{M} keeps combining marks, without which Devanagari and Gujarati
       names lose their matras — "प्रिया" would arrive as "परय". */
    .replace(/[^\p{L}\p{M}\s'’-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    /* At most two words. A first name, or a first and last — never a
       sentence someone has smuggled into a forwarded link. */
    .split(" ")
    .slice(0, 2)
    .join(" ")
    .slice(0, 24)
    .trim();

  if (cleaned.replace(/[^\p{L}]/gu, "").length < 2) return "";

  /* Title-case it, so "priya" and "PRIYA" both read as a name rather than
     as a database row. Hyphenated and apostrophed names keep their shape. */
  return cleaned
    .split(" ")
    .map((word) =>
      word
        .split(/([-'’])/)
        .map((part) =>
          /[-'’]/.test(part)
            ? part
            : part.charAt(0).toLocaleUpperCase() + part.slice(1).toLocaleLowerCase(),
        )
        .join(""),
    )
    .join(" ");
}

/** The small line above the greeting. */
export const GATE_EYEBROW = "A private introduction";

/**
 * Rotated one at a time on the gate. The first half are gracious about her
 * — about her time and her curiosity, never her looks, because he hasn't met
 * her and a compliment about a face he hasn't seen is worth nothing. The
 * rest are about what the two of them could actually be, which is the thing
 * worth enticing her with.
 */
export const GATE_LINES = [
  "Whoever thought of introducing us has good taste.",
  "You didn't have to open this. Thank you for being curious.",
  "Somewhere past this page is a Sunday morning, two cups of chai, and nowhere to be.",
  "A house that's loud at Diwali and completely quiet on a Tuesday night.",
  "Someone in your corner at every family wedding for the next fifty years.",
  "A man who answers the phone, and who comes home for dinner.",
  "Nine nights of Garba every year, and someone to find you in the crowd.",
  "Most of these pages are a list of facts. This one is an actual person.",
];

export const GATE_ENTER = "Come in";
export const GATE_SKIP = "Skip to the compatibility calculator";

/** Shown in place of her name when the link carries no name at all. */
/**
 * The greeting itself. "Jai Shree Krishna" is how Heran actually opens — it
 * is the first line of his own letter further down the page — so the door
 * should sound like him rather than like a form letter.
 */
export const GATE_GREETING = "Jai Shree Krishna,";

/** Shown when the link carries no name at all. */
export const GATE_FALLBACK_GREETING = "Jai Shree Krishna.";

/* --------------------------------------------------------- the time slots */

/**
 * Heran's timezone. Arizona does not observe daylight saving, so Phoenix is
 * UTC-7 all year — which is why the picker can anchor a wall-clock hour to an
 * absolute instant with plain arithmetic instead of a timezone library.
 */
export const HOST_TIME_ZONE = "America/Phoenix";
export const HOST_UTC_OFFSET_HOURS = -7;
export const HOST_TZ_LABEL = "Phoenix time";

/** Minutes per slot. */
export const SLOT_MINUTES = 30;

/** How many days to offer, today included. */
export const SLOT_DAYS = 3;

/**
 * Never offer a slot starting sooner than this. Someone reading at 6:58pm
 * should not be invited to propose 7:00pm.
 */
export const SLOT_LEAD_HOURS = 3;

/**
 * The hours worth offering, as wall-clock times in Phoenix. Two windows
 * rather than one long stretch: the middle of a working day is not a
 * reasonable hour to take this particular call, and neither is 11pm.
 */
export const SLOT_WINDOWS: { from: string; to: string }[] = [
  { from: "12:00", to: "13:30" },
  { from: "17:00", to: "20:30" },
];

export const SLOTS_HEADING = "Or just pick a time.";

export const SLOTS_INTRO =
  "Thirty minutes, a real conversation, no pressure. Pick whatever suits you and it will write the message for you — all you do is hit send.";

/** Shown when every slot in the window has already passed. */
export const SLOTS_EMPTY =
  "Nothing left in the next few days that works. Text me and we'll find a time.";

export const SLOTS_CONFIRM = "Text me to confirm";

/* ---------------------------------------------- the message she sends */

/**
 * Timezones offered in the picker.
 *
 * A curated list, not all four hundred IANA zones: a native <select> with
 * four hundred options is unusable on a phone, and these cover where a
 * Gujarati family is realistically reading from. Her detected zone is added
 * to the top automatically when it is not already here, so nobody is ever
 * forced to pick a wrong one.
 */
export const TIME_ZONES: { id: string; label: string }[] = [
  { id: "America/Los_Angeles", label: "Pacific — Los Angeles, Seattle" },
  { id: "America/Phoenix", label: "Arizona — Phoenix" },
  { id: "America/Denver", label: "Mountain — Denver, Salt Lake City" },
  { id: "America/Chicago", label: "Central — Chicago, Dallas, Houston" },
  { id: "America/New_York", label: "Eastern — New York, Atlanta, Toronto" },
  { id: "America/Vancouver", label: "Canada — Vancouver" },
  { id: "Europe/London", label: "United Kingdom — London" },
  { id: "Europe/Dublin", label: "Ireland — Dublin" },
  { id: "Europe/Paris", label: "Europe — Paris, Berlin, Amsterdam" },
  { id: "Asia/Dubai", label: "UAE — Dubai, Abu Dhabi" },
  { id: "Asia/Kolkata", label: "India — Mumbai, Ahmedabad, Delhi" },
  { id: "Asia/Singapore", label: "Singapore" },
  { id: "Asia/Hong_Kong", label: "Hong Kong" },
  { id: "Australia/Perth", label: "Australia — Perth" },
  { id: "Australia/Sydney", label: "Australia — Sydney, Melbourne" },
  { id: "Pacific/Auckland", label: "New Zealand — Auckland" },
  { id: "Africa/Nairobi", label: "Kenya — Nairobi" },
  { id: "Africa/Johannesburg", label: "South Africa — Johannesburg" },
];

export const TZ_LABEL = "Your timezone";

/**
 * The fields she fills in before sending. Only the name is asked for
 * firmly; everything else is optional, because every extra required box on
 * a form is a reason to close the tab. "Introduced by" earns its place on
 * this particular page — most of these calls start with somebody's aunt.
 */
export const TEMPLATE_FIELDS = {
  nameLabel: "Your name",
  namePlaceholder: "Priya",
  cityLabel: "Where you're based",
  cityPlaceholder: "Dallas, TX",
  introLabel: "Who introduced us",
  introPlaceholder: "Your mum's friend, a cousin, nobody at all",
  noteLabel: "Anything you'd like me to know",
  notePlaceholder: "Optional — one line is plenty",
} as const;

export const TEMPLATE_HEADING = "Now let's write it for you.";

export const TEMPLATE_PREVIEW_LABEL = "This is exactly what gets sent";

export const TEMPLATE_SEND = "Open my messages";
export const TEMPLATE_COPY = "Copy the message";
export const TEMPLATE_COPIED = "Copied";
export const TEMPLATE_EMAIL = "Email it instead";

export const TEMPLATE_PRIVACY =
  "Nothing here is stored or sent anywhere by this page — it only fills in your own messaging app, and you decide whether to hit send.";

/* ------------------------------------------------------------- my story */

export type Chapter = {
  /** Short mono label down the rail. */
  marker: string;
  title: string;
  body: string;
};

/**
 * The narrative spine of the page: the human story, in order.
 *
 * Every chapter is drawn from a fact already stated elsewhere in this file —
 * the journey, the degree, the companies, the side note. None of them carry
 * a year, because the biodata does not give founding dates and guessing at
 * them would put words in Heran's mouth. Phases, not timestamps.
 */
export const STORY: Chapter[] = [
  {
    marker: "Beginning",
    title: "Born in London, to a Gujarati family",
    body: "A Patel household a long way from Gujarat, holding on to all of it anyway — the language at the dinner table, the festivals in the calendar, the pure-veg kitchen. None of that ever felt like a rule I was handed. It felt like home, and it still does.",
  },
  {
    marker: "Growing up",
    title: "Then Orange County, California",
    body: "I grew up in the suburbs with a tight Gujarati community around us, which is a particular kind of childhood: everybody's parents were your parents, every weekend had somebody's function in it, and you learned early that you belong to more people than just your own family.",
  },
  {
    marker: "Studying",
    title: "Computer Science and Electrical Engineering at UC Irvine",
    body: "Down the road from where I grew up. I liked engineering because it is honest work — either the thing runs or it doesn't, and no amount of talking changes that. I still think about most problems that way.",
  },
  {
    marker: "Working",
    title: "Learning to actually build software",
    body: "I took a job shipping software and found out I was good at it. Today I'm Director of Product Engineering at a fintech firm, and I genuinely like it — which I know is not the thing a founder is supposed to say.",
  },
  {
    marker: "Building",
    title: "Founding Rameelo, and filling arenas at Navratri",
    body: "Rameelo started because the Garba nights I loved deserved a better way to get people through the door. It has now brought more than fifty thousand people together across nights in the USA. Nine nights a year I'm not a founder or an engineer — I'm somebody's host, on a mic, watching a floor fill up.",
  },
  {
    marker: "Now",
    title: "Arizona, on purpose",
    body: "I moved to Phoenix and built a real estate portfolio here that I manage myself. Sunshine, space, and thirty minutes to a trailhead. I like putting my hand on the things I build — buildings have that over software.",
  },
  {
    marker: "Alongside",
    title: "Writing and speaking about the rest of it",
    body: "Part-time, I write and speak about ambition, faith, and keeping your head straight while you chase things. It keeps me honest — it's hard to talk about balance on a Thursday and then live badly on a Friday.",
  },
];

export const STORY_CLOSE =
  "That's the shape of it so far. The part I'm looking forward to writing is the part with somebody else in it.";

/* ------------------------------------------------------- values & living */

export type Value = {
  /** Icon key handled by ValueGrid. */
  icon: string;
  title: string;
  body: string;
};

/**
 * What the life actually looks like, rather than a list of adjectives.
 * Each one restates something from the biodata in the first person.
 */
export const VALUES: Value[] = [
  {
    icon: "lotus",
    title: "Gujarati, in practice",
    body: "Patel, Charotar roots on both sides, and a household that stayed Gujarati across two countries. I'd want our home to sound like it too — not only at weddings and Navratri.",
  },
  {
    icon: "bowl",
    title: "Pure vegetarian",
    body: "Vegetarian, no eggs, always have been. A veg kitchen is home to me rather than a restriction — undhiyu in winter, khichdi after a long day.",
  },
  {
    icon: "home",
    title: "Family at the centre",
    body: "Sunday calls, loud dinners, everybody in everybody's business in the best way. You wouldn't be marrying into a quiet family. You'd be marrying into a warm one.",
  },
  {
    icon: "diya",
    title: "Faith, quietly",
    body: "Spirituality is a practice in my house, not a performance for other people. It's how I keep perspective when the work gets loud.",
  },
  {
    icon: "spark",
    title: "Ambition with a shut-off valve",
    body: "Two companies and a day job I like. I also know where the off switch is: I'm home for dinner, and the noise of my work stays my job to carry.",
  },
  {
    icon: "pulse",
    title: "Health as a habit",
    body: "Gym most mornings, Arizona trails before the heat wakes up. The ask isn't that you join me at 6am — it's a walk together after dinner.",
  },
  {
    icon: "plane",
    title: "Experiences over things",
    body: "Passport stays ready. There's a list of places I've been saving to see with someone rather than photograph alone.",
  },
];

/* ------------------------------------------------- the future I envision */

export const FUTURE_LEAD =
  "I've thought about this properly, so here it is plainly — not as a demand, but as what I'd like us to build and what I'd hold up my end of.";

export type Intention = { title: string; body: string };

export const FUTURE: Intention[] = [
  {
    title: "A partnership, fully committed",
    body: "Two people who chose each other and keep choosing. The wedding is the start of the effort, not the end of it.",
  },
  {
    title: "A peaceful home",
    body: "Whatever the day did to either of us, the house is where it gets set down. Calm is something you build on purpose, and I'd work at it.",
  },
  {
    title: "Gujarati values, lived together",
    body: "A veg kitchen, both sets of parents close, festivals that actually get celebrated, and children who know where they come from.",
  },
  {
    title: "Respect, and room to grow",
    body: "You'd never have to shrink anything about yourself to fit into my life. Whatever you're building gets the same room mine does.",
  },
  {
    title: "A family, when we're both ready",
    body: "I'd hope for children fairly soon after marriage — ideally within a year or so — but together, when it's right for both of us, never on a schedule I set alone.",
  },
  {
    title: "Parenting and the house, shared",
    body: "School runs, cooking, the boring admin of a household — split honestly, not listed on the fridge and then quietly left to you.",
  },
  {
    title: "Both of our ambitions, backed",
    body: "Your work, your studies, your business — I'd want to be the person who makes those easier, not the reason they got postponed.",
  },
];

/* ---------------------------------------------------- who I hope to meet */

export const MEET_LEAD = LOOKING_FOR_LEAD;

export type Hope = { title: string; body: string };

/**
 * Written as hopes rather than requirements. Two of these are genuinely
 * firm — the veg home and wanting children — and the honest list further
 * down the page says so outright, so this section doesn't have to pretend
 * to be a filter as well.
 */
export const MEET: Hope[] = [
  {
    title: "Gujarati, and glad about it",
    body: "Someone who shares the culture and wants to keep it alive in our home rather than visit it twice a year.",
  },
  {
    title: "Vegetarian",
    body: "A veg home matters to me. If you're already vegetarian, that part of our life needs no negotiating at all.",
  },
  {
    title: "Born or raised in the States",
    body: "Less a rule about where you were born than about the life we'd recognise in each other — I grew up between two countries and it shapes how I see most things.",
  },
  {
    title: "Family-oriented",
    body: "Close to your parents, happy to be close to mine, and looking forward to a house with family moving through it.",
  },
  {
    title: "Emotionally grown-up",
    body: "Someone who says the hard thing kindly and on the day, rather than filing it away. I'd do the same for you.",
  },
  {
    title: "Serious about marriage",
    body: "Not looking to date indefinitely. Looking for the person, and willing to be honest early about whether this is it.",
  },
  {
    title: "Wanting motherhood, for your own reasons",
    body: "Not because it's expected of you, and not on my timeline — because it's something you want for yourself too.",
  },
];

export const MEET_NOTE =
  "None of that is a checklist I score people against. It's what I've learned I'm actually looking for, written down so you don't have to guess at it.";

/* ---------------------------------------------------------------- biodata */

export type BiodataRow = { label: string; value: string };

/**
 * The biodata, split in two deliberately.
 *
 * PUBLIC_BIODATA is everything safe to put on a page anyone could reach: the
 * matching facts a family actually needs. PRIVATE_BIODATA holds what a
 * stranger has no business with — the exact date and time of birth, his
 * parents' full names, and his direct phone and personal email. Those render
 * only on the invite-gated page (`/marriage/invite`), never here.
 *
 * `quickFacts()` above follows the same rule: it prints the birth month and
 * year, not the day.
 */
export const PUBLIC_BIODATA: BiodataRow[] = [
  { label: "Name", value: "Heran Patel" },
  { label: "Born", value: "April 1996, in London, U.K." },
  { label: "Height", value: "6 ft" },
  { label: "Diet", value: "Pure vegetarian — no eggs" },
  { label: "Based in", value: "Phoenix, Arizona" },
  { label: "Community", value: "Gujarati · Patel · Charotar" },
  { label: "Cho-gaam", value: "Nadiad and Karamsad, Gujarat" },
  { label: "Citizenship", value: "British citizen, U.S. Green Card holder" },
  {
    label: "Education",
    value: "B.S. Computer Science & Electrical Engineering, UC Irvine",
  },
  {
    label: "Work",
    value:
      "Director of Product Engineering at a fintech firm; Founder & CEO of Rameelo; a real estate portfolio in Arizona",
  },
  { label: "Family", value: "Father, mother, and one younger brother" },
];

export const PRIVATE_BIODATA: BiodataRow[] = [
  { label: "Full date of birth", value: "25 April 1996" },
  { label: "Time of birth", value: `${BIRTH_TIME}, London, U.K.` },
  { label: "Father", value: "Kamlesh Chimanbhai Patel — cho-gaam Nadiad, Gujarat" },
  { label: "Mother", value: "Meena Shashikant Patel — cho-gaam Karamsad, Gujarat" },
  { label: "Brother", value: "Arjun Patel — younger" },
  { label: "Direct number", value: CONTACT.phone },
  { label: "Personal email", value: CONTACT.email },
];

export const BIODATA_HEADING = "The biodata, in one table.";

export const BIODATA_NOTE =
  "Everything a family usually asks for, in one place — read it, forward it, print it.";

/** Shown under the public table, where the withheld rows would otherwise be. */
export const BIODATA_PRIVATE_NOTE =
  "A few details aren't on a page anyone can open: my exact date and time of birth, my parents' full names, and my direct number and personal email. If you'd like the full version — for your parents, or for a jyotish — just ask and I'll send the private link.";

export const BIODATA_REQUEST_CTA = "Request the detailed biodata";

/* ------------------------------------------------ the invite-gated page */

export const INVITE_HEADING = "The detailed biodata";

export const INVITE_LEAD =
  "Everything on the public profile, plus the details I keep off it. Please treat it the way you'd want yours treated.";

export const INVITE_LOCKED_HEADING = "This one needs an invitation";

export const INVITE_LOCKED_LINE =
  "The detailed biodata is shared by private link rather than published. Text or email me and I'll send yours — it takes a minute.";

export const INVITE_BACK = "Back to the profile";

/* --------------------------------------------------- introduction video */

/**
 * The optional personal introduction.
 *
 * `src` is empty, so `IntroVideo` renders nothing at all — the brief asks for
 * the component to stay disabled rather than show a placeholder video, and an
 * empty `src` is how that is expressed. To turn it on: drop an MP4 in
 * `public/video/`, a poster frame in `public/images/marriage/`, a WebVTT
 * caption track beside the video, and fill in all four fields.
 */
export const INTRO_VIDEO: {
  src: string;
  poster: string;
  posterAlt: string;
  captions: string;
  heading: string;
  line: string;
} = {
  src: "",
  poster: "",
  posterAlt: "",
  captions: "",
  heading: "Hello, properly.",
  line: "Reading about someone only gets you so far. Here's a minute of me talking, so you can hear how I actually sound.",
};

/* -------------------------------------------------------- connection CTA */

export type ConnectIntent = {
  id: string;
  title: string;
  line: string;
  cta: string;
  /** How the action opens: a text message, an email, or the slot picker. */
  channel: "sms" | "email" | "slots";
  /** Pre-filled message body, so she never faces an empty box. */
  body?: string;
  subject?: string;
};

export const CONNECT_INTENTS: ConnectIntent[] = [
  {
    id: "interest",
    title: "Say you're interested",
    line: "Two lines is plenty. I'd rather hear from you than wonder.",
    cta: "Send a hello",
    channel: "sms",
    body: "Hi Heran — I came across your profile and I'd like to know more.",
  },
  {
    id: "biodata",
    title: "Ask for the detailed biodata",
    line: "The full version, including the details kept off the public page.",
    cta: "Request it",
    channel: "email",
    subject: "Detailed biodata request",
    body: "Hi Heran — could you send me the detailed biodata?\n\nName:\nWhere I'm based:\nWho introduced us:\n",
  },
  {
    id: "message",
    title: "Write me a proper message",
    line: "Whatever you'd actually want to say. Questions are very welcome.",
    cta: "Write to me",
    channel: "email",
    subject: "Hello from —",
  },
  {
    id: "call",
    title: "Set up a first conversation",
    line: "Thirty minutes on the phone. Pick a time that suits you, just below.",
    cta: "Pick a time",
    channel: "slots",
  },
];

export const CONNECT_HEADING = "If any of that sounded like you.";

export const CONNECT_LINE =
  "There's no form to fill in and nothing to sign up for. Pick whichever of these feels easiest — and if none of them do, that's completely alright too.";

export const CONNECT_VOLUNTARY =
  "Entirely up to you, with no hard feelings either way. If you've read this far and it isn't a fit, I'm still glad you looked.";
