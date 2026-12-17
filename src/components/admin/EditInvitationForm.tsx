"use client";

import { useActionState } from "react";

import { updateInvitation, type EditState } from "@/app/admin/marriage/invitations/actions";

export default function EditInvitationForm({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  const [state, action, pending] = useActionState<EditState, FormData>(updateInvitation, {
    status: "idle",
  });

  return (
    <form action={action} className="adm-form">
      <input type="hidden" name="id" value={id} />
      {children}

      {state.status === "error" ? (
        <p className="adm-error" role="alert">
          {state.message}
        </p>
      ) : null}

      <div className="adm-actions">
        <button type="submit" className="adm-btn adm-btn-solid" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        {state.status === "saved" ? (
          <span className="adm-saved" role="status">
            Saved.
          </span>
        ) : null}
      </div>
    </form>
  );
}
