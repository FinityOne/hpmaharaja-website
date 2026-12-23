"use client";

import { useEffect, useRef, useState } from "react";

import {
  BLANK_DRAFT,
  BLANK_ITEM,
  displayAmount,
  formatDate,
  formatMoney,
  lines,
  MAX_IMAGES,
  META_FIELDS,
  PARTY_FIELDS,
  receiptFileName,
  receiptTitle,
  SAMPLE_DRAFT,
  SUMMARY_FIELDS,
  sumItems,
  type FieldDef,
  type ReceiptDraft,
  type SavedReceipt,
} from "@/lib/receipts";
import { readImageFile } from "./readImage";
import {
  loadLibrary,
  loadWorkspace,
  newReceiptId,
  saveLibrary,
  saveWorkspace,
  type WriteResult,
} from "./storage";

/**
 * The whole tool: a form on the left, the receipt it produces on the right.
 *
 * The preview is not a preview of a pending action — it is the same draft
 * state the inputs are bound to, re-rendered on every keystroke. There is no
 * "generate" step, and there should not be one: the sheet on the right fills
 * in as the form on the left is filled in.
 *
 * Nothing leaves the browser. There is no form action and no fetch. The draft
 * lives in React state and is mirrored into localStorage, saved receipts live
 * in a second localStorage key, and the finished PDF comes out of the
 * browser's own print dialog. That matters here: these fields are the kind of
 * thing a clinic prints, and they have no business being posted anywhere.
 *
 * Printing is done with CSS rather than a PDF library. `@media print` in
 * globals.css hides every chrome element on the page and leaves the `.rc-paper`
 * block alone on the sheet, so what prints is exactly what the preview shows.
 *
 * See `storage.ts` for what is kept on disk and how a full quota is handled.
 */

/** Each date field and the one it fills in for. */
const DATE_PARTNER: Record<string, "serviceDate" | "issueDate" | undefined> = {
  serviceDate: "issueDate",
  issueDate: "serviceDate",
};

export default function ReceiptBuilder() {
  const [draft, setDraft] = useState<ReceiptDraft>(BLANK_DRAFT);
  const [confirmingClear, setConfirmingClear] = useState(false);
  /* The server renders the blank draft and an empty library; both are only
     read after mount, so the first client render matches the HTML. */
  const [restored, setRestored] = useState(false);
  const [library, setLibrary] = useState<SavedReceipt[]>([]);
  /* Which saved receipt the draft came from, so "Update" knows what it is
     updating. Null means the draft is not yet in the library. */
  const [openId, setOpenId] = useState<string | null>(null);
  /* The last save that had to drop attachments to fit, so the form can say
     so — otherwise the loss only shows up on a reload, too late to act on. */
  const [trimmed, setTrimmed] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [saveNote, setSaveNote] = useState("");
  const [imageError, setImageError] = useState("");
  const [reading, setReading] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  /* Which date fields currently hold a value copied from the other one, and
     so may be overwritten by a later change. A ref, not state: it changes
     only alongside a draft update that re-renders anyway. */
  const autoDate = useRef<Record<string, boolean>>({});
  const clearTimer = useRef<number | null>(null);
  const noteTimer = useRef<number | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const form = useRef<HTMLElement | null>(null);
  /* Set when Enter at the end of the charges adds a line, so the new row can
     be focused once React has rendered it. */
  const focusNewItem = useRef(false);

  useEffect(() => {
    const workspace = loadWorkspace();
    setDraft(workspace.draft);
    setOpenId(workspace.openId);
    setLibrary(loadLibrary());
    setRestored(true);
  }, []);

  /* The in-progress draft is mirrored on every change; the library is only
     written when something is deliberately saved. */
  useEffect(() => {
    if (!restored) return;
    const result = saveWorkspace({ draft, openId });
    setTrimmed(result === "trimmed" && draft.images.length > 0);
  }, [draft, openId, restored]);

  useEffect(
    () => () => {
      if (clearTimer.current) window.clearTimeout(clearTimer.current);
      if (noteTimer.current) window.clearTimeout(noteTimer.current);
    },
    [],
  );

  /* ---------------------------------------------------------- the library */

  const openEntry = openId ? library.find((entry) => entry.id === openId) : undefined;

  /* Compared as JSON rather than field by field: the draft is plain data, and
     a deep equality helper here would need updating every time a field is
     added — exactly the kind of thing that silently stops being true. */
  const dirty = openEntry
    ? JSON.stringify(openEntry.draft) !== JSON.stringify(draft)
    : false;

  const flash = (message: string) => {
    setSaveNote(message);
    if (noteTimer.current) window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setSaveNote(""), 4000);
  };

  /** Writes `entries`, reports a trim, and only commits state if it stuck. */
  const commitLibrary = (entries: SavedReceipt[], trimId?: string): WriteResult => {
    const result = saveLibrary(entries, trimId);
    if (result === "failed") {
      setStorageError(
        "This browser has no room left to save. Delete a saved receipt, or print this one before you leave the page.",
      );
      return result;
    }
    setStorageError("");
    setLibrary(entries);
    return result;
  };

  /** Saves the draft as a new library entry, or updates the open one. */
  const saveCurrent = (asNew = false) => {
    const id = asNew || !openId ? newReceiptId() : openId;
    const entry: SavedReceipt = { id, savedAt: new Date().toISOString(), draft };
    const rest = library.filter((existing) => existing.id !== id);
    const result = commitLibrary([entry, ...rest], id);
    if (result === "failed") return;
    setOpenId(id);
    flash(
      result === "trimmed"
        ? "Saved — but without the images, which were too large for this browser."
        : asNew || !openEntry
          ? "Saved to this browser."
          : "Updated.",
    );
  };

  /**
   * Swaps the whole draft out, and forgets which dates were copies.
   *
   * The dates on a saved or example receipt were put there deliberately, so
   * neither of them is a copy that a later edit is free to overwrite.
   */
  const replaceDraft = (next: ReceiptDraft) => {
    autoDate.current = {};
    setDraft(next);
  };

  /** Loads a saved receipt back into the form, where it can be edited. */
  const openSaved = (id: string) => {
    const entry = library.find((existing) => existing.id === id);
    if (!entry) return;
    replaceDraft(entry.draft);
    setOpenId(entry.id);
    setImageError("");
    setConfirmingDelete(null);
    flash(`Opened “${receiptTitle(entry.draft)}”.`);
  };

  /** A copy, left unsaved, so last month's receipt can seed this month's. */
  const duplicateSaved = (id: string) => {
    const entry = library.find((existing) => existing.id === id);
    if (!entry) return;
    replaceDraft(entry.draft);
    setOpenId(null);
    setConfirmingDelete(null);
    flash("Copied into the form — save it to add a second receipt.");
  };

  const deleteSaved = (id: string) => {
    if (confirmingDelete !== id) {
      setConfirmingDelete(id);
      return;
    }
    setConfirmingDelete(null);
    commitLibrary(library.filter((entry) => entry.id !== id));
    /* The form keeps whatever is in it; it just is not attached to a saved
       receipt any more, so the next save makes a new one. */
    if (openId === id) setOpenId(null);
  };

  /** Starts a fresh receipt without touching what is already saved. */
  const startNew = () => {
    replaceDraft(BLANK_DRAFT());
    setOpenId(null);
    setImageError("");
    flash("Started a new receipt.");
  };

  /**
   * Setting either date fills the other one.
   *
   * On most receipts the service happened and the receipt was written the
   * same day, so typing the date twice is pure friction. The copy is a
   * default, never an override: the partner field is only filled while it is
   * empty or still holds a value this put there (tracked in `autoDate`).
   * Touch it yourself and it stops following — including if you then go back
   * and change the first date.
   */
  const set = <K extends keyof ReceiptDraft>(key: K, value: ReceiptDraft[K]) => {
    const partner = DATE_PARTNER[key as string];

    if (partner) {
      /* This field was just typed into, so it is no longer a copy. */
      autoDate.current[key as string] = false;
    }

    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      if (
        partner &&
        typeof value === "string" &&
        value &&
        (!prev[partner] || autoDate.current[partner])
      ) {
        next[partner] = value;
        autoDate.current[partner] = true;
      }
      return next;
    });
  };

  const setItem = (id: string, key: "service" | "date" | "amount", value: string) =>
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, [key]: value } : item)),
    }));

  const addItem = () => setDraft((prev) => ({ ...prev, items: [...prev.items, BLANK_ITEM()] }));

  const removeItem = (id: string) =>
    setDraft((prev) => {
      const items = prev.items.filter((item) => item.id !== id);
      /* Never leave the charges section with nothing to type into. */
      return { ...prev, items: items.length ? items : [BLANK_ITEM()] };
    });

  /* ------------------------------------------------------------ attachments */

  const addFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const picked = Array.from(fileList);
    const images = picked.filter((file) => file.type.startsWith("image/"));
    const room = Math.max(0, MAX_IMAGES - draft.images.length);
    const accepted = images.slice(0, room);

    const problems: string[] = [];
    if (images.length < picked.length) problems.push("skipped files that aren't images");
    if (accepted.length < images.length) problems.push(`kept the first ${MAX_IMAGES}`);

    setReading(true);
    const results = await Promise.all(
      accepted.map((file) =>
        readImageFile(file).catch((error: Error) => {
          problems.push(error.message);
          return null;
        }),
      ),
    );
    setReading(false);

    const loaded = results.filter((image) => image !== null);
    if (loaded.length) {
      setDraft((prev) => ({ ...prev, images: [...prev.images, ...loaded] }));
    }
    setImageError(problems.join(" · "));
  };

  const setCaption = (id: string, caption: string) =>
    setDraft((prev) => ({
      ...prev,
      images: prev.images.map((image) =>
        image.id === id ? { ...image, caption } : image,
      ),
    }));

  const removeImage = (id: string) =>
    setDraft((prev) => ({
      ...prev,
      images: prev.images.filter((image) => image.id !== id),
    }));

  /* Order is the order they print in, so it has to be changeable without a
     drag interaction — which would need pointer handling and would not work
     from a keyboard. */
  const moveImage = (id: string, by: -1 | 1) =>
    setDraft((prev) => {
      const index = prev.images.findIndex((image) => image.id === id);
      const next = index + by;
      if (index < 0 || next < 0 || next >= prev.images.length) return prev;
      const images = [...prev.images];
      [images[index], images[next]] = [images[next], images[index]];
      return { ...prev, images };
    });

  /* "Clear" asks twice, inline, instead of opening a browser confirm dialog —
     and forgets it was asked after a few seconds. */
  const handleClear = () => {
    if (!confirmingClear) {
      setConfirmingClear(true);
      clearTimer.current = window.setTimeout(() => setConfirmingClear(false), 4000);
      return;
    }
    if (clearTimer.current) window.clearTimeout(clearTimer.current);
    setConfirmingClear(false);
    setImageError("");
    replaceDraft(BLANK_DRAFT());
    /* Emptying the form must not empty the saved receipt it came from: it is
       detached instead, so the next save creates a new entry rather than
       overwriting a real receipt with a blank one. */
    setOpenId(null);
  };

  /* ------------------------------------------------------------- keyboard */

  /**
   * Tab goes to the next field, and Enter does too.
   *
   * Filling this form is a typing job, and the form's own buttons were in the
   * way of it: tabbing out of a charge's amount landed on that row's × before
   * the next charge, and again on the arrows between every attachment
   * caption. Those buttons are marked `data-tab-skip` and skipped on the way
   * forward — but only forward, so Shift+Tab still reaches every one of them
   * and nothing becomes keyboard-unreachable.
   *
   * Enter moves to the next field outright, skipping buttons altogether,
   * which is how every other ledger-shaped form behaves. In a textarea it
   * still makes a new line, and on a button it still presses the button.
   */
  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    const root = form.current;
    const active = document.activeElement as HTMLElement | null;
    if (!root || !active || !root.contains(active)) return;

    if (event.key === "Tab" && !event.shiftKey) {
      const order = focusables(root);
      const here = order.indexOf(active);
      if (here < 0) return;
      let next = here + 1;
      while (next < order.length && skippable(order[next])) next += 1;
      /* Only intervene if something was actually skipped; otherwise let the
         browser do what it was going to do anyway. */
      if (next !== here + 1 && next < order.length) {
        event.preventDefault();
        order[next].focus();
      }
      return;
    }

    if (event.key !== "Enter" || active.tagName !== "INPUT") return;

    /* Enter on the last charge adds the next one, which is the whole point of
       a line-item table — but only once there is something on the line to
       follow, so a stray Enter doesn't litter the form with blank rows. */
    if (active.dataset.lastItem !== undefined) {
      const last = draft.items[draft.items.length - 1];
      if (last && (last.service.trim() || last.amount.trim() || last.date.trim())) {
        event.preventDefault();
        focusNewItem.current = true;
        addItem();
        return;
      }
    }

    const fields = focusables(root).filter(
      (el) => (el.tagName === "TEXTAREA" || el.tagName === "INPUT") && !skippable(el),
    );
    const here = fields.indexOf(active);
    if (here < 0 || here === fields.length - 1) return;
    event.preventDefault();
    fields[here + 1].focus();
  };

  /* The row Enter just created does not exist until React has rendered it. */
  useEffect(() => {
    if (!focusNewItem.current) return;
    focusNewItem.current = false;
    const rows = form.current?.querySelectorAll<HTMLInputElement>("[data-item-service]");
    rows?.[rows.length - 1]?.focus();
  }, [draft.items.length]);

  /* ---------------------------------------------------------------- print */

  /**
   * Names the file, then opens the print dialog.
   *
   * "Save as PDF" takes its suggested file name from `document.title`, which
   * is otherwise the page title for every receipt alike. Swapping the title
   * for `receiptFileName(draft)` is the only hook a browser gives for this —
   * there is no API for naming the output — so the real title is put back as
   * soon as the dialog closes. `afterprint` does not fire everywhere, hence
   * the timeout as a backstop; restoring twice is harmless.
   */
  const printReceipt = () => {
    const original = document.title;
    const restore = () => {
      document.title = original;
      window.removeEventListener("afterprint", restore);
    };
    document.title = receiptFileName(draft);
    window.addEventListener("afterprint", restore);
    window.setTimeout(restore, 1000);
    window.print();
  };

  return (
    <div className="rc-layout">
      <section
        className="rc-form"
        aria-label="Receipt details"
        ref={form}
        onKeyDown={onKeyDown}
      >
        <div className="rc-toolbar">
          <button type="button" className="rc-solid" onClick={() => saveCurrent()}>
            {openEntry ? "Update saved receipt" : "Save to this browser"}
          </button>
          {openEntry ? (
            <button type="button" className="rc-ghost" onClick={() => saveCurrent(true)}>
              Save as a copy
            </button>
          ) : null}
          <button type="button" className="rc-ghost" onClick={startNew}>
            New
          </button>
          <button type="button" className="rc-ghost" onClick={() => replaceDraft(SAMPLE_DRAFT())}>
            Fill an example
          </button>
          <button
            type="button"
            className={`rc-ghost${confirmingClear ? " is-arming" : ""}`}
            onClick={handleClear}
          >
            {confirmingClear ? "Tap again to clear" : "Clear"}
          </button>
        </div>

        <p className="rc-status">
          {openEntry ? (
            <>
              Editing <strong>{receiptTitle(openEntry.draft)}</strong>
              {dirty ? " · unsaved changes" : " · saved"}
            </>
          ) : (
            "Not saved yet — this draft is kept as you type, but it won't appear in the list below until you save it."
          )}
        </p>

        {saveNote ? <p className="rc-note">{saveNote}</p> : null}
        {storageError ? <p className="rc-warn">{storageError}</p> : null}

        {library.length ? (
          <Fieldset title={`Saved receipts (${library.length})`}>
            <ul className="rc-saved-list">
              {library.map((entry) => (
                <li
                  key={entry.id}
                  className={`rc-saved${entry.id === openId ? " is-open" : ""}`}
                >
                  <div className="rc-saved-head">
                    <p className="rc-saved-title">{receiptTitle(entry.draft)}</p>
                    <p className="rc-saved-meta">
                      {[
                        formatDate(entry.draft.serviceDate),
                        displayAmount(
                          entry.draft.total,
                          entry.draft.currency.trim() || "$",
                        ),
                        entry.draft.images.length
                          ? `${entry.draft.images.length} image${entry.draft.images.length > 1 ? "s" : ""}`
                          : "",
                        `saved ${savedAtLabel(entry.savedAt)}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <div className="rc-saved-buttons">
                    <button
                      type="button"
                      className="rc-mini"
                      onClick={() => openSaved(entry.id)}
                      disabled={entry.id === openId && !dirty}
                    >
                      {entry.id === openId ? (dirty ? "Revert" : "Open") : "Open"}
                    </button>
                    <button
                      type="button"
                      className="rc-mini"
                      onClick={() => duplicateSaved(entry.id)}
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      className={`rc-mini${confirmingDelete === entry.id ? " is-arming" : ""}`}
                      onClick={() => deleteSaved(entry.id)}
                    >
                      {confirmingDelete === entry.id ? "Really delete" : "Delete"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </Fieldset>
        ) : null}

        {/* Provider and patient are the same shape — a name and a block of
            detail — so they sit beside each other wherever the column is wide
            enough, instead of pushing the charges below the fold. */}
        <div className="rc-parties">
          {PARTY_FIELDS.map((group) => (
            <Fieldset key={group.title} title={group.title}>
              {group.fields.map((field) => (
                <Field key={field.key} def={field} draft={draft} set={set} />
              ))}
            </Fieldset>
          ))}
        </div>

        <Fieldset title="Reference">
          {META_FIELDS.map((field) => (
            <Field key={field.key} def={field} draft={draft} set={set} />
          ))}
        </Fieldset>

        <Fieldset title="Charges">
          <Field
            def={{
              key: "serviceType",
              label: "Type of service rendered",
              hint: "Eye exam, root canal, flu shot, annual physical, office visit copay…",
              placeholder: "Annual eye exam",
              wide: true,
            }}
            draft={draft}
            set={set}
          />

          <div className="rc-items">
            <div className="rc-items-head" aria-hidden="true">
              <span>Line item</span>
              <span>Date</span>
              <span>Amount</span>
              <span />
            </div>
            {draft.items.map((item, index) => (
              <div className="rc-item" key={item.id}>
                <input
                  className="rc-input"
                  value={item.service}
                  onChange={(e) => setItem(item.id, "service", e.target.value)}
                  placeholder={index === 0 ? "Comprehensive eye exam" : "Add another charge"}
                  aria-label={`Line item ${index + 1} description`}
                  data-item-service=""
                />
                <input
                  className="rc-input"
                  type="date"
                  value={item.date}
                  onChange={(e) => setItem(item.id, "date", e.target.value)}
                  aria-label={`Line item ${index + 1} date`}
                />
                <input
                  className="rc-input rc-input-num"
                  value={item.amount}
                  onChange={(e) => setItem(item.id, "amount", e.target.value)}
                  placeholder="0.00"
                  inputMode="decimal"
                  aria-label={`Line item ${index + 1} amount`}
                  {...(index === draft.items.length - 1 ? { "data-last-item": "" } : {})}
                />
                <button
                  type="button"
                  className="rc-item-drop"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove line item ${index + 1}`}
                  data-tab-skip=""
                >
                  &times;
                </button>
              </div>
            ))}
            <button type="button" className="rc-add" onClick={addItem}>
              + Add a line
            </button>
            <p className="rc-hint">
              Leave a line&rsquo;s date blank and it uses the date of service.
            </p>
          </div>
        </Fieldset>

        <Fieldset title="Totals">
          <label className="rc-field">
            <span className="rc-label">Currency symbol</span>
            <input
              className="rc-input"
              value={draft.currency}
              onChange={(e) => set("currency", e.target.value)}
              placeholder="$"
              maxLength={4}
            />
          </label>
          {SUMMARY_FIELDS.map((field) => (
            <Field key={field.key} def={field} draft={draft} set={set} />
          ))}
        </Fieldset>

        <Fieldset title="In words">
          <Field
            def={{
              key: "description",
              label: "Description of the charges",
              hint: "Anything the line items don't explain — what was done, what insurance covered, why the balance is what it is.",
              placeholder:
                "Routine annual exam with retinal imaging. Insurance was billed $200 and the remaining $40 was collected at the visit as the patient copay.",
              type: "textarea",
              wide: true,
            }}
            draft={draft}
            set={set}
          />
          <Field
            def={{
              key: "note",
              label: "Closing note",
              hint: "One line at the foot of the receipt.",
              placeholder: "Paid in full. Thank you.",
              wide: true,
            }}
            draft={draft}
            set={set}
          />
        </Fieldset>

        <Fieldset title="Attachments">
          <div className="rc-shots-editor">
            <p className="rc-hint">
              Photos or scans to print under the receipt — the itemised bill,
              an Explanation of Benefits, a prescription slip. Up to{" "}
              {MAX_IMAGES}. They&rsquo;re resized in your browser and never
              uploaded anywhere.
            </p>

            <div className="rc-shots-actions">
              <input
                ref={fileInput}
                id="rc-file"
                className="rc-file"
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  void addFiles(e.target.files);
                  /* Reset so picking the same file twice still fires change. */
                  e.target.value = "";
                }}
              />
              <label className="rc-ghost rc-file-label" htmlFor="rc-file">
                {reading ? "Reading…" : "Add images"}
              </label>
              {draft.images.length ? (
                <span className="rc-hint">
                  {draft.images.length} of {MAX_IMAGES}
                </span>
              ) : null}
            </div>

            {imageError ? <p className="rc-warn">{imageError}</p> : null}
            {trimmed ? (
              <p className="rc-warn">
                Too large to save to this browser — the typed fields are kept,
                but the images will be gone if you reload. Print before you do.
              </p>
            ) : null}

            {draft.images.length ? (
              <ul className="rc-shot-list">
                {draft.images.map((image, index) => (
                  <li key={image.id} className="rc-shot-row">
                    {/* eslint-disable-next-line @next/next/no-img-element --
                        a data URL from the viewer's own disk; next/image
                        would try to optimise a file that has no URL. */}
                    <img className="rc-shot-thumb" src={image.src} alt="" />
                    <div className="rc-shot-fields">
                      <input
                        className="rc-input"
                        value={image.caption}
                        onChange={(e) => setCaption(image.id, e.target.value)}
                        placeholder={image.name}
                        aria-label={`Caption for ${image.name}`}
                      />
                      {/* Reorder and remove sit between one caption and the
                          next, so they are skipped going forward and reached
                          with Shift+Tab. */}
                      <div className="rc-shot-buttons" data-tab-skip-group="">
                        <button
                          type="button"
                          className="rc-mini"
                          onClick={() => moveImage(image.id, -1)}
                          disabled={index === 0}
                          aria-label={`Move ${image.name} earlier`}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="rc-mini"
                          onClick={() => moveImage(image.id, 1)}
                          disabled={index === draft.images.length - 1}
                          aria-label={`Move ${image.name} later`}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="rc-mini"
                          onClick={() => removeImage(image.id)}
                          aria-label={`Remove ${image.name}`}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </Fieldset>

        <p className="rc-privacy">
          Everything you type, and every image you attach, stays in this
          browser. Nothing is uploaded, and the draft is saved only to this
          device so a reload doesn&rsquo;t lose it.
        </p>
      </section>

      <section className="rc-preview" aria-label="Receipt preview">
        <div className="rc-preview-inner">
          <div className="rc-preview-bar">
            <span className="label">Preview</span>
            <span className="rc-filename" title="Suggested file name for the PDF">
              {receiptFileName(draft)}.pdf
            </span>
            <button type="button" className="rc-print" onClick={printReceipt}>
              Print / Save PDF
            </button>
          </div>
          <Receipt draft={draft} />
        </div>
      </section>
    </div>
  );
}

/* ----------------------------------------------------------------- form bits */

const FOCUSABLE =
  'input:not([type="hidden"]):not(:disabled), textarea:not(:disabled), select:not(:disabled), button:not(:disabled), a[href]';

/**
 * Everything inside `root` that Tab would stop on, in the order it stops.
 *
 * Read fresh on every keystroke rather than cached: rows and attachments come
 * and go, and a stale list would send focus to an element that is no longer
 * on the page. The file input is deliberately kept — it is invisible, but
 * focusing it is how the picker is opened without a mouse.
 */
/**
 * Whether Tab should pass over this control on the way forward.
 *
 * Either marked itself, or inside a group of such controls — the reorder and
 * remove buttons under an attachment's caption are three in a row, and one
 * attribute on their row says so once.
 */
function skippable(el: HTMLElement): boolean {
  return (
    el.hasAttribute("data-tab-skip") || el.closest("[data-tab-skip-group]") !== null
  );
}

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.tabIndex >= 0 && (el.offsetParent !== null || el.classList.contains("rc-file")),
  );
}

/**
 * "saved 14:20" for today, "saved 3 Dec" before that.
 *
 * Only ever runs in the browser — the library is read after mount, so the
 * list is empty in the server-rendered HTML and there is no clock for the
 * two renders to disagree about.
 */
function savedAtLabel(iso: string): string {
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return "";
  const today = new Date();
  const sameDay =
    when.getFullYear() === today.getFullYear() &&
    when.getMonth() === today.getMonth() &&
    when.getDate() === today.getDate();
  return sameDay
    ? when.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    : when.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function Fieldset({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rc-set">
      <legend className="rc-set-title">{title}</legend>
      <div className="rc-grid">{children}</div>
    </fieldset>
  );
}

function Field({
  def,
  draft,
  set,
}: {
  def: FieldDef;
  draft: ReceiptDraft;
  set: <K extends keyof ReceiptDraft>(key: K, value: ReceiptDraft[K]) => void;
}) {
  const value = draft[def.key];
  const shared = {
    className: "rc-input",
    value: typeof value === "string" ? value : "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(def.key, e.target.value as ReceiptDraft[typeof def.key]),
    placeholder: def.placeholder,
  };

  return (
    <label className={`rc-field${def.wide ? " rc-field-wide" : ""}`}>
      <span className="rc-label">{def.label}</span>
      {def.type === "textarea" ? (
        <textarea {...shared} rows={3} />
      ) : (
        <input {...shared} type={def.type === "date" ? "date" : "text"} />
      )}
      {def.hint ? <span className="rc-hint">{def.hint}</span> : null}
    </label>
  );
}

/* -------------------------------------------------------------- the receipt */

function Receipt({ draft }: { draft: ReceiptDraft }) {
  const currency = draft.currency.trim() || "$";

  const itemRows = draft.items.filter(
    (item) => item.service.trim() || item.amount.trim() || item.date.trim(),
  );
  const itemSum = sumItems(draft.items);

  /* A typed total always wins. The sum of the lines is only a convenience for
     the common case of leaving it blank — the tool should never argue with a
     figure someone entered on purpose. */
  const typedTotal = draft.total.trim();
  const totalText = typedTotal
    ? displayAmount(typedTotal, currency)
    : itemSum !== null
      ? formatMoney(itemSum, currency)
      : "";
  const totalIsDerived = !typedTotal && totalText !== "";

  const responsibleText = displayAmount(draft.responsible, currency);
  const paidText = displayAmount(draft.paid, currency);

  /* Identifies the attachment pages without repeating the whole header. */
  const subhead = [
    draft.patientName.trim(),
    draft.providerName.trim(),
    formatDate(draft.serviceDate),
    draft.receiptNo.trim() ? `No. ${draft.receiptNo.trim()}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const providerLines = lines(draft.providerDetail);
  const patientLines = lines(draft.patientDetail);
  const descriptionParas = lines(draft.description);

  const meta = [
    { label: "Date of service", value: formatDate(draft.serviceDate) },
    { label: "Date issued", value: formatDate(draft.issueDate) },
    { label: "Payment method", value: draft.method.trim() },
  ].filter((row) => row.value);

  const totals = [
    { label: "Total amount", value: totalText, derived: totalIsDerived, strong: false },
    { label: "Amount you are responsible for", value: responsibleText, derived: false, strong: true },
    { label: "Amount paid", value: paidText, derived: false, strong: false },
  ].filter((row) => row.value);

  const isEmpty =
    !draft.providerName.trim() &&
    !draft.patientName.trim() &&
    !draft.serviceType.trim() &&
    itemRows.length === 0 &&
    totals.length === 0 &&
    meta.length === 0 &&
    providerLines.length === 0 &&
    patientLines.length === 0 &&
    descriptionParas.length === 0 &&
    draft.images.length === 0;

  return (
    <article className="rc-paper">
      <header className="rc-paper-head">
        <div>
          <p className="rc-kicker">Receipt</p>
          {draft.providerName.trim() ? (
            <h2 className="rc-issuer">{draft.providerName.trim()}</h2>
          ) : null}
          {providerLines.length ? (
            <address className="rc-address">
              {providerLines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </address>
          ) : null}
        </div>
        {draft.receiptNo.trim() ? (
          <p className="rc-no">
            <span className="rc-kicker">No.</span>
            <span>{draft.receiptNo.trim()}</span>
          </p>
        ) : null}
      </header>

      {isEmpty ? (
        <p className="rc-empty">
          Fill in whatever you have on the left. Every field is optional — the
          blanks simply don&rsquo;t print.
        </p>
      ) : null}

      {draft.patientName.trim() || patientLines.length ? (
        <section className="rc-block">
          <p className="rc-kicker">Patient</p>
          {draft.patientName.trim() ? (
            <p className="rc-patient">{draft.patientName.trim()}</p>
          ) : null}
          {patientLines.length ? (
            <address className="rc-address">
              {patientLines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </address>
          ) : null}
        </section>
      ) : null}

      {meta.length ? (
        <dl className="rc-meta">
          {meta.map((row) => (
            <div key={row.label}>
              <dt className="rc-kicker">{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {draft.serviceType.trim() ? (
        <section className="rc-block">
          <p className="rc-kicker">Service rendered</p>
          <p className="rc-service">{draft.serviceType.trim()}</p>
        </section>
      ) : null}

      {itemRows.length ? (
        <table className="rc-table">
          <thead>
            <tr>
              <th scope="col">Charge</th>
              <th scope="col">Date</th>
              <th scope="col">Amount</th>
            </tr>
          </thead>
          <tbody>
            {itemRows.map((item) => (
              <tr key={item.id}>
                <td>{item.service.trim() || "—"}</td>
                {/* A line with no date of its own is dated by the receipt —
                    the documented behaviour of a blank item date, and one
                    less field to retype when every charge is from the same
                    visit. */}
                <td className="rc-td-date">
                  {formatDate(item.date || draft.serviceDate)}
                </td>
                <td className="rc-td-num">{displayAmount(item.amount, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      {totals.length ? (
        <dl className="rc-totals">
          {totals.map((row) => (
            <div key={row.label} className={row.strong ? "is-strong" : undefined}>
              <dt>
                {row.label}
                {row.derived ? <span className="rc-derived"> sum of charges</span> : null}
              </dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {descriptionParas.length ? (
        <section className="rc-block rc-notes">
          <p className="rc-kicker">About these charges</p>
          {descriptionParas.map((para) => (
            <p key={para.slice(0, 32)}>{para}</p>
          ))}
        </section>
      ) : null}

      {draft.images.length ? (
        <section className="rc-shots">
          <p className="rc-kicker">Attachments</p>
          {/* The attachments start their own page on paper, so the sheet
              repeats who and when — the two things someone sorting a stack of
              scans needs, and both already on the receipt. */}
          {subhead ? <p className="rc-shots-sub">{subhead}</p> : null}
          <div className="rc-shot-grid">
            {draft.images.map((image, index) => (
              <figure key={image.id} className="rc-shot">
                {/* eslint-disable-next-line @next/next/no-img-element --
                    see the note on the editor thumbnails above. */}
                <img src={image.src} alt={image.caption.trim() || image.name} />
                {/* Numbered whether or not a caption was typed: a page that
                    gets separated from the receipt can still be put back in
                    order. */}
                <figcaption>
                  <span className="rc-shot-index">
                    Attachment {index + 1} of {draft.images.length}
                  </span>
                  {image.caption.trim() ? ` · ${image.caption.trim()}` : ""}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {draft.note.trim() ? <p className="rc-foot">{draft.note.trim()}</p> : null}
    </article>
  );
}
