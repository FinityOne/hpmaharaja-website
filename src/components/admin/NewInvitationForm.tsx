"use client";

import Link from "next/link";
import { useActionState } from "react";

import { createInvitation, type CreateState } from "@/app/admin/marriage/invitations/actions";
import CopyButton from "./CopyButton";

/**
 * The generator.
 *
 * THE THIRTY-SECOND PATH
 * ----------------------
 * Every field except the invitation type is optional and the type has a
 * default, so the fastest real invitation is: open the page, tap Generate,
 * tap Copy. Typing a first name makes it personal and takes about four
 * seconds more. Nothing is required that Heran would have to go and look up.
 *
 * On success the link is shown here, with the one copy button that matters,
 * rather than redirecting to a list he would then have to search.
 *
 * `children` is the field set, passed in from the server component so the
 * fields themselves stay server-rendered.
 */
export default function NewInvitationForm({ children }: { children: React.ReactNode }) {
  const [state, action, pending] = useActionState<CreateState, FormData>(createInvitation, {
    status: "idle",
  });

  if (state.status === "created") {
    return (
      <section className="adm-created" aria-live="polite">
        <h2 className="adm-h2">
          {state.name ? `${state.name}'s invitation is ready.` : "Invitation ready."}
        </h2>
        <p className="adm-note">
          This is the only time the link is shown. It is stored as a hash, so it
          cannot be looked up later — copy it now, or reissue a new one from the
          invitation&rsquo;s own page.
        </p>

        <output className="adm-link">{state.url}</output>

        <div className="adm-actions">
          <CopyButton
            value={state.url}
            label="Copy the link"
            className="adm-btn adm-btn-solid"
          />
          <Link href={`/admin/marriage/invitations/${state.id}`} className="adm-btn">
            Write the message
          </Link>
          <Link href="/admin/marriage/invitations/new" className="adm-btn">
            Generate another
          </Link>
          <Link href="/admin/marriage/invitations" className="adm-btn">
            All invitations
          </Link>
        </div>
      </section>
    );
  }

  return (
    <form action={action} className="adm-form">
      {children}

      {state.status === "error" ? (
        <p className="adm-error" role="alert">
          {state.message}
        </p>
      ) : null}

      <div className="adm-actions">
        <button type="submit" className="adm-btn adm-btn-solid" disabled={pending}>
          {pending ? "Generating…" : "Generate invitation"}
        </button>
        <Link href="/admin/marriage/invitations" className="adm-btn">
          Cancel
        </Link>
      </div>
    </form>
  );
}
