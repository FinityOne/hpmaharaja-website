import {
  INTRO_SOURCES,
  INVITATION_TYPES,
  type Invitation,
} from "@/lib/invitations/types";

/**
 * The invitation fields, shared by the generator and the editor.
 *
 * A server component with no state of its own: both forms are plain
 * `<form action={...}>` posts, so the browser keeps the values and React does
 * not need to. That also means the generator works with JavaScript still
 * loading, which matters when the thirty-second target is being measured on a
 * phone on mobile data.
 *
 * Field order follows the order Heran actually fills them in: who, how they
 * came up, what to say, then the settings he mostly leaves alone.
 */
export default function InvitationFields({
  invitation,
  /** Default expiry for a new invitation, as a yyyy-mm-dd string. */
  defaultExpiry,
}: {
  invitation?: Invitation;
  defaultExpiry?: string;
}) {
  const expiryValue = invitation?.expiresAt
    ? invitation.expiresAt.slice(0, 10)
    : defaultExpiry;

  return (
    <>
      <div className="adm-grid">
        <label className="adm-field" htmlFor="recipientFirstName">
          <span className="adm-label">First name — optional</span>
          <input
            id="recipientFirstName"
            name="recipientFirstName"
            type="text"
            className="adm-input"
            placeholder="Priya"
            maxLength={40}
            defaultValue={invitation?.recipientFirstName ?? ""}
            autoComplete="off"
          />
          <span className="adm-note">
            Used for the greeting. Leave it blank for &ldquo;Hello.&rdquo; — it
            never appears in the link.
          </span>
        </label>

        <label className="adm-field" htmlFor="invitationType">
          <span className="adm-label">Invitation type</span>
          <select
            id="invitationType"
            name="invitationType"
            className="adm-input"
            defaultValue={invitation?.invitationType ?? "general"}
          >
            {INVITATION_TYPES.map((type) => (
              <option key={type.id} value={type.id}>
                {type.label}
              </option>
            ))}
          </select>
        </label>

        <label className="adm-field" htmlFor="introSource">
          <span className="adm-label">Introduction source — optional</span>
          <input
            id="introSource"
            name="introSource"
            type="text"
            className="adm-input"
            list="intro-sources"
            maxLength={80}
            defaultValue={invitation?.introSource ?? ""}
            autoComplete="off"
          />
          <datalist id="intro-sources">
            {INTRO_SOURCES.map((source) => (
              <option key={source} value={source} />
            ))}
          </datalist>
        </label>

        <label className="adm-field" htmlFor="referredBy">
          <span className="adm-label">Referred by — optional</span>
          <input
            id="referredBy"
            name="referredBy"
            type="text"
            className="adm-input"
            placeholder="Nisha aunty"
            maxLength={80}
            defaultValue={invitation?.referredBy ?? ""}
            autoComplete="off"
          />
          <span className="adm-note">
            Shown to her as &ldquo;… suggested I get in touch.&rdquo;
          </span>
        </label>
      </div>

      <label className="adm-field" htmlFor="personalMessage">
        <span className="adm-label">Personal message — optional</span>
        <textarea
          id="personalMessage"
          name="personalMessage"
          className="adm-input adm-textarea"
          rows={5}
          maxLength={2000}
          placeholder="A line or two in your own words. This is the part she'll actually read twice."
          defaultValue={invitation?.personalMessage ?? ""}
        />
        <span className="adm-note">
          Appears on her landing page, signed in your name. Plain text —
          paragraphs are kept, anything else is shown as written.
        </span>
      </label>

      <div className="adm-grid">
        <label className="adm-field" htmlFor="expiresAt">
          <span className="adm-label">Expires</span>
          <input
            id="expiresAt"
            name="expiresAt"
            type="date"
            className="adm-input"
            defaultValue={expiryValue ?? ""}
          />
          <span className="adm-note">
            Blank means it never expires. The link stops working at the end of
            this day.
          </span>
        </label>

        <label className="adm-check" htmlFor="biodataAccess">
          <input
            id="biodataAccess"
            name="biodataAccess"
            type="checkbox"
            defaultChecked={invitation?.biodataAccess ?? false}
          />
          <span>
            <span className="adm-check-label">Allow the private biodata</span>
            <span className="adm-note">
              Adds the formal biodata page to her invitation. Off by default —
              turn it on when things are further along, or when her parents ask.
            </span>
          </span>
        </label>
      </div>

      <label className="adm-field" htmlFor="internalNotes">
        <span className="adm-label">Internal notes — optional</span>
        <textarea
          id="internalNotes"
          name="internalNotes"
          className="adm-input adm-textarea"
          rows={3}
          maxLength={2000}
          placeholder="Only you see this."
          defaultValue={invitation?.internalNotes ?? ""}
        />
        <span className="adm-note">
          Never rendered on any public page. Keep it to what you need to
          remember the conversation.
        </span>
      </label>
    </>
  );
}
