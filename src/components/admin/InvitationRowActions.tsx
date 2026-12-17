"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import {
  deleteInvitation,
  markSent,
  reissueLink,
  renewInvitation,
  revokeInvitation,
} from "@/app/admin/marriage/invitations/actions";
import CopyButton from "./CopyButton";

/**
 * The per-row actions: edit, copy, revoke, renew, delete.
 *
 * COPY, WITH A CAVEAT
 * -------------------
 * "Copy link" cannot copy a link the server does not have — only the token's
 * hash is stored. So the button reissues a fresh token and copies that, and
 * says exactly that on the button, because the old link stops working the
 * moment it is pressed. Pressing it on an invitation already sent is a real
 * mistake to make, so it asks first.
 *
 * DELETE ASKS TWICE
 * -----------------
 * Not a modal — the button turns into its own confirmation. One stray tap on a
 * phone should not delete the note of how he met somebody.
 */
export default function InvitationRowActions({
  id,
  revoked,
  markedSent,
}: {
  id: string;
  revoked: boolean;
  markedSent: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState<null | "delete" | "reissue">(null);
  const [freshLink, setFreshLink] = useState<string | null>(null);

  if (freshLink) {
    return (
      <div className="adm-row-actions">
        <output className="adm-link adm-link-inline">{freshLink}</output>
        <CopyButton value={freshLink} label="Copy" />
        <button type="button" className="adm-mini" onClick={() => setFreshLink(null)}>
          Done
        </button>
      </div>
    );
  }

  return (
    <div className="adm-row-actions">
      <Link href={`/admin/marriage/invitations/${id}`} className="adm-mini">
        Edit
      </Link>

      {confirming === "reissue" ? (
        <>
          <span className="adm-confirm">Old link stops working.</span>
          <button
            type="button"
            className="adm-mini adm-mini-warn"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await reissueLink(id);
                setConfirming(null);
                if (result) setFreshLink(result.url);
              })
            }
          >
            Reissue
          </button>
          <button type="button" className="adm-mini" onClick={() => setConfirming(null)}>
            Keep
          </button>
        </>
      ) : (
        <button type="button" className="adm-mini" onClick={() => setConfirming("reissue")}>
          New link
        </button>
      )}

      <button
        type="button"
        className="adm-mini"
        disabled={pending}
        onClick={() => startTransition(() => markSent(id, !markedSent))}
      >
        {markedSent ? "Not sent" : "Mark sent"}
      </button>

      {revoked ? (
        <button
          type="button"
          className="adm-mini"
          disabled={pending}
          onClick={() => startTransition(() => renewInvitation(id, 90))}
        >
          Renew 90d
        </button>
      ) : (
        <button
          type="button"
          className="adm-mini"
          disabled={pending}
          onClick={() => startTransition(() => revokeInvitation(id))}
        >
          Revoke
        </button>
      )}

      {confirming === "delete" ? (
        <>
          <button
            type="button"
            className="adm-mini adm-mini-warn"
            disabled={pending}
            onClick={() => startTransition(() => deleteInvitation(id))}
          >
            Delete for good
          </button>
          <button type="button" className="adm-mini" onClick={() => setConfirming(null)}>
            Keep
          </button>
        </>
      ) : (
        <button type="button" className="adm-mini" onClick={() => setConfirming("delete")}>
          Delete
        </button>
      )}
    </div>
  );
}
