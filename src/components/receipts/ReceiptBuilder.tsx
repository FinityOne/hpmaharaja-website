"use client";

import { useEffect, useRef, useState } from "react";

import {
  BLANK_DRAFT,
  BLANK_ITEM,
  displayAmount,
  formatDate,
  formatMoney,
  lines,
  META_FIELDS,
  PARTY_FIELDS,
  SAMPLE_DRAFT,
  SUMMARY_FIELDS,
  sumItems,
  type FieldDef,
  type ReceiptDraft,
} from "@/lib/receipts";

/**
 * The whole tool: a form on the left, the receipt it produces on the right.
 *
 * Nothing leaves the browser. There is no form action and no fetch — the
 * draft lives in React state, is mirrored into localStorage so a reload does
 * not lose an afternoon's typing, and the finished receipt is produced by the
 * browser's own print dialog ("Save as PDF"). That matters here: the fields
 * are the kind of thing a clinic prints, and they have no business being
 * posted anywhere.
 *
 * Printing is done with CSS rather than a PDF library. `@media print` in
 * globals.css hides every chrome element on the page and leaves the `.rc-paper`
 * block alone on the sheet, so what prints is exactly what the preview shows.
 */

const STORAGE_KEY = "hp-receipts-draft-v1";

export default function ReceiptBuilder() {
  const [draft, setDraft] = useState<ReceiptDraft>(BLANK_DRAFT);
  const [confirmingClear, setConfirmingClear] = useState(false);
  /* The server renders the blank draft; the saved one is only read after
     mount, so the first client render matches the HTML. */
  const [restored, setRestored] = useState(false);
  const clearTimer = useRef<number | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<ReceiptDraft>;
        /* Spread over a fresh blank so a draft saved before a field existed
           still loads, with the new field empty rather than undefined. */
        setDraft({ ...BLANK_DRAFT(), ...parsed });
      }
    } catch {
      /* Private mode, blocked storage, or a draft from an older shape.
         Starting blank is the right fallback and not worth reporting. */
    }
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      /* Storage full or unavailable — the draft still works for this visit. */
    }
  }, [draft, restored]);

  useEffect(
    () => () => {
      if (clearTimer.current) window.clearTimeout(clearTimer.current);
    },
    [],
  );

  const set = <K extends keyof ReceiptDraft>(key: K, value: ReceiptDraft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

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
    setDraft(BLANK_DRAFT());
  };

  return (
    <div className="rc-layout">
      <section className="rc-form" aria-label="Receipt details">
        <Toolbar
          onSample={() => setDraft(SAMPLE_DRAFT())}
          onClear={handleClear}
          confirmingClear={confirmingClear}
        />

        {PARTY_FIELDS.map((group) => (
          <Fieldset key={group.title} title={group.title}>
            {group.fields.map((field) => (
              <Field key={field.key} def={field} draft={draft} set={set} />
            ))}
          </Fieldset>
        ))}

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
                />
                <button
                  type="button"
                  className="rc-item-drop"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove line item ${index + 1}`}
                >
                  &times;
                </button>
              </div>
            ))}
            <button type="button" className="rc-add" onClick={addItem}>
              + Add a line
            </button>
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

        <p className="rc-privacy">
          Everything you type stays in this browser. Nothing is uploaded, and the
          draft is saved only to this device so a reload doesn&rsquo;t lose it.
        </p>
      </section>

      <section className="rc-preview" aria-label="Receipt preview">
        <div className="rc-preview-inner">
          <div className="rc-preview-bar">
            <span className="label">Preview</span>
            <button type="button" className="rc-print" onClick={() => window.print()}>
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

function Toolbar({
  onSample,
  onClear,
  confirmingClear,
}: {
  onSample: () => void;
  onClear: () => void;
  confirmingClear: boolean;
}) {
  return (
    <div className="rc-toolbar">
      <button type="button" className="rc-ghost" onClick={onSample}>
        Fill an example
      </button>
      <button
        type="button"
        className={`rc-ghost${confirmingClear ? " is-arming" : ""}`}
        onClick={onClear}
      >
        {confirmingClear ? "Tap again to clear" : "Clear"}
      </button>
    </div>
  );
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
    descriptionParas.length === 0;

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
                <td className="rc-td-date">{formatDate(item.date) || ""}</td>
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

      {draft.note.trim() ? <p className="rc-foot">{draft.note.trim()}</p> : null}
    </article>
  );
}
