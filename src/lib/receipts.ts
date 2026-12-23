/**
 * The /receipts builder — field definitions, formatting and the blank draft.
 *
 * EDITING NOTE
 * ------------
 * This file is the whole content layer for the receipt tool. To add, remove or
 * relabel a field, edit `PARTY_FIELDS` / `META_FIELDS` / `SUMMARY_FIELDS` and
 * the matching key on `ReceiptDraft`; the form and the printed receipt both
 * render from these lists and need no changes. Order in the list is the order
 * on screen.
 *
 * Two rules the rest of the tool depends on:
 *
 *  1. **Every field is optional.** Nothing is required, nothing is validated,
 *     and anything left blank is dropped from the printed receipt rather than
 *     printed empty. A receipt with only a name and an amount should still
 *     look deliberate.
 *  2. **Nothing is invented.** The tool formats what is typed and computes a
 *     sum of the line items; it never fills in a provider, a date or a figure
 *     the person did not enter.
 *
 * The core fields come from what a reimbursement or FSA/HSA claim normally
 * asks for: patient name, date of service, provider, total amount, the amount
 * the patient is responsible for, and the type of service rendered.
 */

export type LineItem = {
  id: string;
  /** "Eye exam", "Root canal", "Office visit copay" … */
  service: string;
  /** ISO `yyyy-mm-dd`, or blank to inherit the receipt's service date. */
  date: string;
  /** Raw text as typed; parsed leniently for the running total. */
  amount: string;
};

/**
 * An attached image — a scan of the superbill, a photo of the itemised bill,
 * the Explanation of Benefits, a prescription slip.
 *
 * `src` is a data URL, not a file path or a remote link. There is no database
 * and no upload endpoint behind this tool, so the picture has to travel inside
 * the draft itself: the browser reads the file, downscales it on a canvas and
 * keeps the result in React state. That is also why `MAX_IMAGE_EDGE` exists —
 * a phone photo is several megabytes of base64 otherwise, which is more than
 * localStorage will hold and more resolution than a printed sheet can use.
 */
export type ReceiptImage = {
  id: string;
  src: string;
  /** Printed under the image. Falls back to the file name for the alt text. */
  caption: string;
  name: string;
};

/** Longest edge, in pixels, that an attached image is resized down to. */
export const MAX_IMAGE_EDGE = 1600;

/** JPEG quality used for the downscaled copy. */
export const IMAGE_QUALITY = 0.82;

/**
 * How many images one receipt may carry. Not a technical ceiling — a receipt
 * with twenty photos stapled to it is not a receipt any more, and the whole
 * draft has to fit in one browser's storage.
 */
export const MAX_IMAGES = 12;

export type ReceiptDraft = {
  /* Issued by */
  providerName: string;
  providerDetail: string;
  /* Issued to */
  patientName: string;
  patientDetail: string;
  /* Reference */
  receiptNo: string;
  serviceDate: string;
  issueDate: string;
  /* Charges */
  serviceType: string;
  items: LineItem[];
  /* Money */
  currency: string;
  total: string;
  responsible: string;
  paid: string;
  method: string;
  /* Words */
  description: string;
  note: string;
  /* Attachments */
  images: ReceiptImage[];
};

/**
 * A receipt that has been saved to this browser, as opposed to the draft
 * currently being edited. Reopening one replaces the draft with its contents,
 * so editing and reprinting an old receipt is the same code path as writing a
 * new one — there is no separate read-only mode to keep in step.
 */
export type SavedReceipt = {
  id: string;
  /** ISO timestamp of the last save. Shown in the list, newest first. */
  savedAt: string;
  draft: ReceiptDraft;
};

/**
 * What a saved receipt is called in the list.
 *
 * Derived rather than typed: a name field would be one more thing to fill in
 * on a form whose whole premise is that nothing is required, and the fields
 * that identify a receipt are already on it. Falls back through the things
 * most likely to have been filled in, and never invents one.
 */
export function receiptTitle(draft: ReceiptDraft): string {
  const parties = [draft.patientName.trim(), draft.providerName.trim()].filter(Boolean);
  if (parties.length) return parties.join(" · ");
  if (draft.serviceType.trim()) return draft.serviceType.trim();
  if (draft.receiptNo.trim()) return `Receipt no. ${draft.receiptNo.trim()}`;
  return "Untitled receipt";
}

/**
 * What the saved PDF is called.
 *
 * The browser's print dialog seeds the "Save as PDF" file name from
 * `document.title`, so this string is swapped in just before `window.print()`
 * and swapped back afterwards. Without it every receipt saves as "Receipts"
 * and a folder of claims is a folder of `Receipts (3).pdf`.
 *
 * The convention is `date-provider-first-charge`: the charge date first, so a
 * directory sorts chronologically, then the two things that tell two visits on
 * the same day apart. A blank part is dropped rather than padded with a
 * placeholder, and nothing here is invented — a receipt with nothing filled in
 * is called `receipt`.
 */
export function receiptFileName(draft: ReceiptDraft): string {
  const firstItem = draft.items.find((item) => item.service.trim())?.service ?? "";
  const charge =
    draft.serviceDate.trim() ||
    draft.items.find((item) => item.date.trim())?.date.trim() ||
    draft.issueDate.trim();
  const headline = firstItem || draft.serviceType;

  const parts = [charge, draft.providerName, headline];

  /* Only as a last resort: with no date, no provider and no charge, the
     patient and the receipt number are all there is to tell two files
     apart. */
  if (!charge && !draft.providerName.trim() && !headline.trim()) {
    parts.push(draft.patientName);
    if (draft.receiptNo.trim()) parts.push(`no-${draft.receiptNo.trim()}`);
  }

  const full = parts
    .map((part) => slug(part))
    .filter(Boolean)
    .join("-");

  /* A very long name gets truncated by the OS in ways that can collide; 90
     characters is well inside every limit and still readable. Cut back to a
     word boundary rather than leaving a severed syllable on the end. */
  const name =
    full.length > 90
      ? full.slice(0, 90).replace(/-[^-]*$/, "")
      : full.replace(/-+$/, "");

  return name || "receipt";
}

/** Lowercase, ASCII-ish, hyphen-separated — safe as a file name anywhere. */
function slug(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type FieldDef = {
  key: Exclude<keyof ReceiptDraft, "items" | "images">;
  label: string;
  /** Shown under the input, in small type. Keep it to one short line. */
  hint?: string;
  placeholder?: string;
  type?: "text" | "date" | "textarea";
  /** Half-width on wide screens unless this is set. */
  wide?: boolean;
};

/** The two blocks at the top of the receipt: who issued it, who it is for. */
export const PARTY_FIELDS: { title: string; fields: FieldDef[] }[] = [
  {
    title: "Provider",
    fields: [
      {
        key: "providerName",
        label: "Name of the provider",
        placeholder: "Desert Vision Optometry",
        wide: true,
      },
      {
        key: "providerDetail",
        label: "Address, phone, tax ID",
        hint: "One per line. Printed under the provider name.",
        placeholder: "1420 E Camelback Rd, Suite 200\nPhoenix, AZ 85014\n(602) 555-0142",
        type: "textarea",
        wide: true,
      },
    ],
  },
  {
    title: "Patient",
    fields: [
      {
        key: "patientName",
        label: "Patient name",
        placeholder: "Heran Patel",
        wide: true,
      },
      {
        key: "patientDetail",
        label: "Address, member or policy number",
        hint: "One per line.",
        placeholder: "Member ID 884-20-1193\nPlan: Blue PPO",
        type: "textarea",
        wide: true,
      },
    ],
  },
];

/** The reference strip that runs across the receipt under the header. */
export const META_FIELDS: FieldDef[] = [
  { key: "receiptNo", label: "Receipt number", placeholder: "0001" },
  {
    key: "serviceDate",
    label: "Date of service",
    hint: "Also fills the date issued, until you set that one yourself.",
    type: "date",
  },
  { key: "issueDate", label: "Date issued", type: "date" },
  { key: "method", label: "Payment method", placeholder: "Visa ending 4412" },
];

/** The money block at the foot of the receipt. */
export const SUMMARY_FIELDS: FieldDef[] = [
  {
    key: "total",
    label: "Total amount",
    hint: "Leave blank to use the sum of the charges above.",
    placeholder: "240.00",
  },
  {
    key: "responsible",
    label: "Amount you are responsible for",
    hint: "The patient's share, if this is going on an Explanation of Benefits.",
    placeholder: "40.00",
  },
  { key: "paid", label: "Amount paid", placeholder: "40.00" },
];

export const BLANK_ITEM = (): LineItem => ({
  id: Math.random().toString(36).slice(2, 10),
  service: "",
  date: "",
  amount: "",
});

export const BLANK_DRAFT = (): ReceiptDraft => ({
  providerName: "",
  providerDetail: "",
  patientName: "",
  patientDetail: "",
  receiptNo: "",
  serviceDate: "",
  issueDate: "",
  serviceType: "",
  items: [BLANK_ITEM()],
  currency: "$",
  total: "",
  responsible: "",
  paid: "",
  method: "",
  description: "",
  note: "",
  images: [],
});

/**
 * A worked example, loaded by the "Fill an example" button.
 *
 * It exists so the empty tool can be understood in one click — it is sample
 * data for a fictional clinic, never a default. The button is the only thing
 * that writes it, and "Clear" puts the form back to blank.
 */
export const SAMPLE_DRAFT = (): ReceiptDraft => ({
  providerName: "Desert Vision Optometry",
  providerDetail: "1420 E Camelback Rd, Suite 200\nPhoenix, AZ 85014\n(602) 555-0142",
  patientName: "Heran Patel",
  patientDetail: "Member ID 884-20-1193\nPlan: Blue PPO",
  receiptNo: "0147",
  serviceDate: "2026-11-18",
  issueDate: "2026-11-18",
  serviceType: "Annual eye exam",
  items: [
    { id: "a1", service: "Comprehensive eye exam", date: "2026-11-18", amount: "185.00" },
    { id: "a2", service: "Retinal imaging", date: "2026-11-18", amount: "55.00" },
  ],
  currency: "$",
  total: "",
  responsible: "40.00",
  paid: "40.00",
  method: "Visa ending 4412",
  description:
    "Routine annual exam with retinal imaging. Insurance was billed $200 and the remaining $40 was collected at the visit as the patient copay.",
  note: "Paid in full. Thank you.",
  /* The example stays text-only: an attachment would have to be a real
     photograph shipped in the bundle, and there is nothing honest to put
     there. The attachments section simply does not print until one is added. */
  images: [],
});

/* -------------------------------------------------------------- formatting */

/**
 * Pulls a number out of whatever was typed — "1,240.50", "$1240.5", "1240"
 * all parse. Returns null for anything that has no number in it, so an
 * un-summable line is skipped rather than counted as zero.
 */
export function parseAmount(raw: string): number | null {
  const cleaned = raw.replace(/[^0-9.-]/g, "");
  if (!cleaned || cleaned === "-" || cleaned === ".") return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** Two decimals and thousands separators, prefixed with the chosen symbol. */
export function formatMoney(value: number, currency: string): string {
  const body = Math.abs(value)
    .toFixed(2)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${value < 0 ? "-" : ""}${currency}${body}`;
}

/**
 * Formats a typed money field for the receipt. A field holding a number is
 * normalised; a field holding words ("Waived", "Billed to insurer") is
 * printed exactly as typed, because that is also a true answer.
 */
export function displayAmount(raw: string, currency: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const value = parseAmount(trimmed);
  if (value === null) return trimmed;
  return formatMoney(value, currency);
}

export function sumItems(items: LineItem[]): number | null {
  const values = items
    .map((item) => parseAmount(item.amount))
    .filter((value): value is number => value !== null);
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0);
}

/**
 * `yyyy-mm-dd` → "18 November 2026".
 *
 * Split and rebuilt by hand rather than passed to `new Date()`: a bare ISO
 * date is parsed as UTC and then printed in the viewer's zone, which turns
 * an 18 November appointment into 17 November for anyone west of Greenwich.
 */
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function formatDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return iso.trim();
  const [, year, month, day] = match;
  const name = MONTHS[Number(month) - 1];
  if (!name) return iso.trim();
  return `${Number(day)} ${name} ${year}`;
}

/** Splits a textarea into printable lines, dropping blank ones. */
export function lines(raw: string): string[] {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}
