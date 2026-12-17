"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { submitConnection, type ConnectState } from "@/app/marriage/connect/actions";
import {
  CONNECT_DONE_HEADING,
  CONNECT_DONE_WITHDRAW,
  CONNECT_DONE_WITHDRAW_HEADING,
  CONNECT_FIELDS,
  CONNECT_PRIVACY,
  CONNECT_PRIVACY_HEADING,
  CONNECT_SUBMIT,
  CONNECT_SUBMITTING,
  connectDoneBody,
} from "@/lib/invitations/content";
import { CONTACT_METHODS, type ContactMethod } from "@/lib/invitations/types";

/**
 * The connection form.
 *
 * WHAT IT ASKS FOR, AND WHAT IT DOES NOT
 * --------------------------------------
 * Three things are required: her first name, a way to reach her, and her
 * consent. Everything else is marked optional and looks optional. There is no
 * compatibility questionnaire in front of this form and no "tell us about
 * yourself" wall — the compatibility calculator on /marriage is a toy she can
 * play with if she wants to, never a gate.
 *
 * It does not ask for a surname, a date of birth, a full address, a family
 * background, an income or a photo. None of that is needed to reply to
 * somebody, and asking a stranger for it is how a thoughtful introduction
 * starts feeling like an application form.
 *
 * It is a client component because the contact field's label changes with the
 * method she picks, and because the confirmation replaces the form in place
 * rather than navigating — losing what she typed to a failed submit on a phone
 * with bad signal is the one failure mode worth engineering against.
 */
export default function ConnectForm({ token }: { token?: string }) {
  const [state, action, pending] = useActionState<ConnectState, FormData>(submitConnection, {
    status: "idle",
  });
  const [method, setMethod] = useState<ContactMethod>("text");
  const [copied, setCopied] = useState(false);

  const hint = CONTACT_METHODS.find((entry) => entry.id === method)?.hint ?? "Contact";

  if (state.status === "done") {
    return (
      <section className="inv-done" aria-live="polite">
        <h2 className="inv-done-heading">{CONNECT_DONE_HEADING}</h2>
        <p className="inv-done-para">{connectDoneBody(state.firstName)}</p>

        <div className="inv-done-withdraw">
          <h3 className="inv-done-sub">{CONNECT_DONE_WITHDRAW_HEADING}</h3>
          <p className="inv-done-note">{CONNECT_DONE_WITHDRAW}</p>

          <p className="inv-done-link">
            <Link href={new URL(state.withdrawUrl).pathname}>{state.withdrawUrl}</Link>
          </p>

          <button
            type="button"
            className="mp-btn mp-btn-ghost inv-btn"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(state.withdrawUrl);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              } catch {
                /* Clipboard refused — the link is on screen to copy by hand. */
              }
            }}
          >
            {copied ? "Copied" : "Copy this link"}
          </button>
        </div>
      </section>
    );
  }

  return (
    <form action={action} className="inv-form" noValidate>
      {token ? <input type="hidden" name="token" value={token} /> : null}

      {/* Honeypot. Off-screen rather than display:none, which some bots skip,
          and hidden from assistive technology so it is never announced. */}
      <div className="inv-hp" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <label className="mp-field inv-field" htmlFor="firstName">
        <span className="mp-field-label">{CONNECT_FIELDS.firstNameLabel}</span>
        <input
          id="firstName"
          name="firstName"
          type="text"
          className="mp-field-input"
          placeholder={CONNECT_FIELDS.firstNamePlaceholder}
          autoComplete="given-name"
          maxLength={40}
          required
          aria-describedby={state.status === "error" && state.field === "firstName" ? "form-error" : undefined}
        />
      </label>

      <label className="mp-field inv-field" htmlFor="contactMethod">
        <span className="mp-field-label">{CONNECT_FIELDS.methodLabel}</span>
        <select
          id="contactMethod"
          name="contactMethod"
          className="mp-field-input"
          value={method}
          onChange={(event) => setMethod(event.target.value as ContactMethod)}
        >
          {CONTACT_METHODS.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.label}
            </option>
          ))}
        </select>
      </label>

      <label className="mp-field inv-field" htmlFor="contactValue">
        <span className="mp-field-label">
          {CONNECT_FIELDS.contactLabel} — {hint}
        </span>
        <input
          id="contactValue"
          name="contactValue"
          /* Always `text`: type="tel" and type="email" bring validation and
             keyboards that fight international numbers and handles. */
          type="text"
          inputMode={method === "email" || method === "instagram" ? "text" : "tel"}
          className="mp-field-input"
          autoComplete={method === "email" ? "email" : "tel"}
          maxLength={120}
          required
        />
      </label>

      <label className="mp-field inv-field" htmlFor="generalLocation">
        <span className="mp-field-label">{CONNECT_FIELDS.locationLabel} — optional</span>
        <input
          id="generalLocation"
          name="generalLocation"
          type="text"
          className="mp-field-input"
          placeholder={CONNECT_FIELDS.locationPlaceholder}
          autoComplete="address-level2"
          maxLength={80}
        />
        <span className="inv-field-note">{CONNECT_FIELDS.locationNote}</span>
      </label>

      <label className="mp-field inv-field" htmlFor="preferredTime">
        <span className="mp-field-label">{CONNECT_FIELDS.timeLabel} — optional</span>
        <input
          id="preferredTime"
          name="preferredTime"
          type="text"
          className="mp-field-input"
          placeholder={CONNECT_FIELDS.timePlaceholder}
          maxLength={80}
        />
      </label>

      <label className="mp-field inv-field" htmlFor="introduction">
        <span className="mp-field-label">{CONNECT_FIELDS.introLabel} — optional</span>
        <textarea
          id="introduction"
          name="introduction"
          className="mp-field-input inv-textarea"
          placeholder={CONNECT_FIELDS.introPlaceholder}
          rows={4}
          maxLength={1200}
        />
      </label>

      <label className="inv-consent" htmlFor="consent">
        <input id="consent" name="consent" type="checkbox" required />
        <span>
          <span className="inv-consent-label">{CONNECT_FIELDS.consentLabel}</span>
          <span className="inv-field-note">{CONNECT_FIELDS.consentNote}</span>
        </span>
      </label>

      {state.status === "error" ? (
        <p className="inv-error" id="form-error" role="alert">
          {state.message}
        </p>
      ) : null}

      <button type="submit" className="mp-btn mp-btn-solid inv-btn" disabled={pending}>
        {pending ? CONNECT_SUBMITTING : CONNECT_SUBMIT}
      </button>

      <section className="inv-privacy">
        <h2 className="inv-privacy-heading">{CONNECT_PRIVACY_HEADING}</h2>
        {CONNECT_PRIVACY.map((para) => (
          <p key={para.slice(0, 32)} className="inv-field-note">
            {para}
          </p>
        ))}
      </section>
    </form>
  );
}
