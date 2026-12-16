import { BLANK_DRAFT, type ReceiptDraft, type SavedReceipt } from "@/lib/receipts";

/**
 * Everything the tool keeps on disk, which is to say in this one browser.
 *
 * Two things are stored under two keys:
 *
 *  - the **workspace**: the draft currently being edited, plus the id of the
 *    saved receipt it came from, so a reload drops you back exactly where you
 *    were and a later "Update" still knows which entry it is updating;
 *  - the **library**: the receipts that have been deliberately saved, newest
 *    first, each one a complete draft that can be reopened, edited and
 *    reprinted.
 *
 * There is no server and no database. That makes the storage quota — about
 * 5MB in practice — the real constraint, and attached images are what eats
 * it. Every write here therefore has a fallback that drops images rather than
 * losing the words, and reports which happened so the caller can say so.
 *
 * The draft key is `v2` because the workspace used to be the bare draft with
 * no open-receipt id beside it. Nothing migrates: the tool had not shipped
 * when the shape changed, and a stale v1 draft is simply ignored.
 */

const DRAFT_KEY = "hp-receipts-draft-v2";
const LIBRARY_KEY = "hp-receipts-library-v1";

export type Workspace = { draft: ReceiptDraft; openId: string | null };

/** What a write did. `trimmed` means it succeeded, but without the images. */
export type WriteResult = "ok" | "trimmed" | "failed";

export function loadWorkspace(): Workspace {
  const fallback: Workspace = { draft: BLANK_DRAFT(), openId: null };
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Workspace>;
    if (!parsed.draft) return fallback;
    /* Spread over a fresh blank so a draft saved before a field existed still
       loads, with the new field empty rather than undefined. */
    return {
      draft: { ...BLANK_DRAFT(), ...parsed.draft },
      openId: parsed.openId ?? null,
    };
  } catch {
    /* Private mode, blocked storage, or a draft from an older shape.
       Starting blank is the right fallback and not worth reporting. */
    return fallback;
  }
}

export function saveWorkspace(workspace: Workspace): WriteResult {
  return write(DRAFT_KEY, workspace, (value) => ({
    ...value,
    draft: { ...value.draft, images: [] },
  }));
}

export function loadLibrary(): SavedReceipt[] {
  try {
    const raw = window.localStorage.getItem(LIBRARY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedReceipt[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry.id === "string" && entry.draft)
      .map((entry) => ({ ...entry, draft: { ...BLANK_DRAFT(), ...entry.draft } }));
  } catch {
    return [];
  }
}

/**
 * Writes the library.
 *
 * On a quota failure it retries with the images stripped from `trimId` only —
 * the entry being saved. Stripping every entry would quietly gut receipts
 * saved weeks ago to make room for today's, which is not a trade the tool
 * gets to make on someone's behalf.
 */
export function saveLibrary(entries: SavedReceipt[], trimId?: string): WriteResult {
  return write(LIBRARY_KEY, entries, (value) =>
    value.map((entry) =>
      entry.id === trimId ? { ...entry, draft: { ...entry.draft, images: [] } } : entry,
    ),
  );
}

/** Serialise, and on a quota error serialise the slimmed-down version. */
function write<T>(key: string, value: T, slim: (value: T) => T): WriteResult {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return "ok";
  } catch {
    try {
      window.localStorage.setItem(key, JSON.stringify(slim(value)));
      return "trimmed";
    } catch {
      /* Storage unavailable entirely, or still too large with the images
         gone. The draft in memory is untouched and still printable. */
      return "failed";
    }
  }
}

export function newReceiptId(): string {
  return `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
