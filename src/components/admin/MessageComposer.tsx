"use client";

import { useMemo, useState, useTransition } from "react";

import { reissueLink, saveDraft } from "@/app/admin/marriage/invitations/actions";
import { PLATFORM_LIMITS, composeMessage } from "@/lib/invitations/messages";
import {
  MESSAGE_LENGTHS,
  TONES,
  type MessageLength,
  type Tone,
} from "@/lib/invitations/types";
import CopyButton from "./CopyButton";

/**
 * The message composition interface.
 *
 * HOW IT WORKS
 * ------------
 * Drafts are generated locally from the templates in
 * src/lib/invitations/messages.ts — no round trip, so changing the tone
 * re-renders the draft as fast as the radio button moves. "Regenerate" bumps a
 * variant counter, which rotates the phrasing of every clause rather than
 * reshuffling the same one.
 *
 * Editing the draft takes it off the generator: once Heran has touched a word,
 * nothing regenerates underneath him. "Regenerate" then becomes an explicit
 * "throw mine away", which it says.
 *
 * THE LINK FIELD
 * --------------
 * Heran pastes the link, or presses "New link" to mint one. The server cannot
 * fill it in, because it only ever stored the token's hash — see
 * src/lib/invitations/tokens.ts. That is a deliberate trade: a link that can
 * be recovered from the database is a link a database leak hands out.
 *
 * NOTHING IS SENT FROM HERE
 * -------------------------
 * There is no send button, no Instagram API, no scheduled delivery, no
 * automation of any kind. The composer produces text and puts it on the
 * clipboard. Heran opens the app himself, reads what he is about to send, and
 * sends it himself — which is both the requirement and the only version of a
 * personal introduction that is actually personal.
 */
export default function MessageComposer({
  invitationId,
  defaultFirstName,
  defaultContext,
  defaultPlatform,
  savedDraft,
}: {
  invitationId: string;
  defaultFirstName: string;
  defaultContext: string;
  defaultPlatform: string;
  savedDraft: string | null;
}) {
  const [firstName, setFirstName] = useState(defaultFirstName);
  const [platform, setPlatform] = useState(defaultPlatform);
  const [context, setContext] = useState(defaultContext);
  const [sharedInterest, setSharedInterest] = useState("");
  const [tone, setTone] = useState<Tone>("warm");
  const [length, setLength] = useState<MessageLength>("medium");
  const [link, setLink] = useState("");
  const [variant, setVariant] = useState(0);

  /* Null while the draft is generator-owned; a string once Heran has typed. */
  const [edited, setEdited] = useState<string | null>(savedDraft);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const generated = useMemo(
    () =>
      composeMessage({
        firstName: firstName.trim() || null,
        platform: platform || null,
        context: context.trim() || null,
        tone,
        sharedInterest: sharedInterest.trim() || null,
        link: link.trim() || "[paste the invitation link]",
        length,
        variant,
      }),
    [firstName, platform, context, tone, sharedInterest, link, length, variant],
  );

  const draft = edited ?? generated;
  const limit = PLATFORM_LIMITS[platform];
  const overLimit = limit !== undefined && draft.length > limit;

  return (
    <section className="adm-composer">
      <h2 className="adm-h2">Write the message</h2>
      <p className="adm-note">
        Drafts are a starting point. Change whatever sounds like someone else —
        it is meant to be read as coming from you.
      </p>

      <div className="adm-grid">
        <label className="adm-field" htmlFor="c-name">
          <span className="adm-label">Her first name</span>
          <input
            id="c-name"
            className="adm-input"
            value={firstName}
            maxLength={40}
            onChange={(event) => setFirstName(event.target.value)}
          />
        </label>

        <label className="adm-field" htmlFor="c-platform">
          <span className="adm-label">Platform</span>
          <select
            id="c-platform"
            className="adm-input"
            value={platform}
            onChange={(event) => setPlatform(event.target.value)}
          >
            {["Instagram", "Facebook", "WhatsApp", "Text message", "Email", "Matrimonial site"].map(
              (option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ),
            )}
          </select>
        </label>

        <label className="adm-field" htmlFor="c-context">
          <span className="adm-label">How you came to be introduced</span>
          <input
            id="c-context"
            className="adm-input"
            placeholder="your mum's friend Nisha"
            value={context}
            maxLength={80}
            onChange={(event) => setContext(event.target.value)}
          />
        </label>

        <label className="adm-field" htmlFor="c-interest">
          <span className="adm-label">Something you have in common — optional</span>
          <input
            id="c-interest"
            className="adm-input"
            placeholder="her Himalayan trek"
            value={sharedInterest}
            maxLength={80}
            onChange={(event) => setSharedInterest(event.target.value)}
          />
          <span className="adm-note">
            Only what she has said publicly or told you herself. Referring to
            something she never shared reads as research, not interest.
          </span>
        </label>
      </div>

      <fieldset className="adm-fieldset">
        <legend className="adm-label">Tone</legend>
        <div className="adm-chips">
          {TONES.map((option) => (
            <label
              key={option.id}
              className={`adm-chip ${tone === option.id ? "is-on" : ""}`}
            >
              <input
                type="radio"
                name="tone"
                value={option.id}
                checked={tone === option.id}
                onChange={() => setTone(option.id)}
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="adm-fieldset">
        <legend className="adm-label">Length</legend>
        <div className="adm-chips">
          {MESSAGE_LENGTHS.map((option) => (
            <label
              key={option.id}
              className={`adm-chip ${length === option.id ? "is-on" : ""}`}
              title={option.hint}
            >
              <input
                type="radio"
                name="length"
                value={option.id}
                checked={length === option.id}
                onChange={() => setLength(option.id)}
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="adm-field" htmlFor="c-link">
        <span className="adm-label">Invitation link</span>
        <div className="adm-inline">
          <input
            id="c-link"
            className="adm-input"
            placeholder="https://hpmaharaja.com/marriage/invite/…"
            value={link}
            onChange={(event) => setLink(event.target.value)}
          />
          <button
            type="button"
            className="adm-btn"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await reissueLink(invitationId);
                if (result) setLink(result.url);
              })
            }
          >
            New link
          </button>
        </div>
        <span className="adm-note">
          Paste the link you copied when you generated this invitation.
          &ldquo;New link&rdquo; mints a fresh one — which stops the previous
          link working, so don&rsquo;t use it on an invitation already sent.
        </span>
      </label>

      <label className="adm-field" htmlFor="c-draft">
        <span className="adm-label">
          Draft · {draft.length} characters
          {limit !== undefined ? ` of ${limit}` : ""}
        </span>
        <textarea
          id="c-draft"
          className="adm-input adm-draft"
          rows={14}
          value={draft}
          onChange={(event) => {
            setEdited(event.target.value);
            setSaved(false);
          }}
        />
        {overLimit ? (
          <span className="adm-error">
            Longer than {platform} allows. Shorten it, or send it as two messages.
          </span>
        ) : null}
        {edited !== null ? (
          <span className="adm-note">Edited by you — the generator has stepped back.</span>
        ) : null}
      </label>

      <div className="adm-actions">
        <CopyButton
          value={draft}
          label="Copy message"
          copiedLabel="Copied"
          className="adm-btn adm-btn-solid"
        />

        <CopyButton
          value={link}
          label="Copy link"
          copiedLabel="Link copied"
          className="adm-btn"
        />

        <button
          type="button"
          className="adm-btn"
          onClick={() => {
            setVariant((current) => current + 1);
            /* Regenerating discards an edited draft, which is why the label
               says so once there is one to discard. */
            setEdited(null);
            setSaved(false);
          }}
        >
          {edited !== null ? "Discard edits & regenerate" : "Regenerate"}
        </button>

        <button
          type="button"
          className="adm-btn"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await saveDraft(invitationId, draft);
              setSaved(true);
            })
          }
        >
          {saved ? "Saved" : "Save draft"}
        </button>
      </div>

      <p className="adm-note">
        Nothing is sent from here. Copy it, open the app, read it once more, and
        send it yourself.
      </p>
    </section>
  );
}
