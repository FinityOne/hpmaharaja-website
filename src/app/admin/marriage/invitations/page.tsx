import type { Metadata } from "next";
import Link from "next/link";

import { signOut } from "@/app/admin/login/actions";
import InvitationRowActions from "@/components/admin/InvitationRowActions";
import { requireAdmin } from "@/lib/admin-guard";
import { getStore, hasDatabase } from "@/lib/invitations/store";
import {
  contactMethodLabel,
  invitationStatus,
  invitationTypeLabel,
  recipientLabel,
  type ConnectionResponse,
} from "@/lib/invitations/types";

/**
 * The invitation list.
 *
 * WHAT IT SHOWS, AND WHAT IT CANNOT
 * ---------------------------------
 * Who it was for, where the introduction came from, when it was made, when it
 * lapses, whether it is live, whether Heran ticked it as sent, and whether she
 * chose to write back.
 *
 * It cannot show whether she opened it, when, from where, or on what. None of
 * that is recorded anywhere in this system — not withheld from the page, not
 * recorded. The columns that exist are the ones that can be filled in from
 * what Heran did and what she volunteered, and that is the complete list.
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Invitations",
  robots: { index: false, follow: false, nocache: true },
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** The response, as the row's "associated record". */
function responseSummary(response: ConnectionResponse | undefined): string {
  if (!response) return "—";
  if (response.withdrawnAt) return "Withdrawn";
  return `${response.firstName} · ${contactMethodLabel(response.contactMethod)}`;
}

export default async function InvitationsPage() {
  await requireAdmin();

  const store = await getStore();
  const [invitations, responses] = await Promise.all([
    store.listInvitations(),
    store.listResponses(),
  ]);

  /* One response per invitation in the list — the newest, if somebody wrote
     twice. The detail page shows them all. */
  const byInvitation = new Map<string, ConnectionResponse>();
  for (const response of responses) {
    if (response.invitationId && !byInvitation.has(response.invitationId)) {
      byInvitation.set(response.invitationId, response);
    }
  }

  const live = invitations.filter((i) => invitationStatus(i) === "active").length;
  const waiting = responses.filter((r) => !r.withdrawnAt).length;

  return (
    <main className="adm">
      <header className="adm-head">
        <p className="adm-eyebrow">hpmaharaja.com · admin</p>
        <h1 className="adm-h1">Marriage invitations</h1>
        <p className="adm-lede">
          {invitations.length} total · {live} live · {waiting}{" "}
          {waiting === 1 ? "person has" : "people have"} written back.
        </p>

        <div className="adm-actions">
          <Link href="/admin/marriage/invitations/new" className="adm-btn adm-btn-solid">
            New invitation
          </Link>
          <form action={signOut}>
            <button type="submit" className="adm-btn">
              Sign out
            </button>
          </form>
        </div>
      </header>

      {!hasDatabase() ? (
        <div className="adm-notice">
          <p>
            <strong>No database configured.</strong> Invitations are being written
            to <code>.data/marriage-invitations.json</code> on this machine, which
            does not persist on Vercel. Set <code>SUPABASE_URL</code> and{" "}
            <code>SUPABASE_SERVICE_ROLE_KEY</code> and apply{" "}
            <code>supabase/migrations/0001_marriage_invitations.sql</code> before
            relying on it.
          </p>
        </div>
      ) : null}

      {invitations.length === 0 ? (
        <p className="adm-empty">
          Nothing yet. <Link href="/admin/marriage/invitations/new">Generate the first one.</Link>
        </p>
      ) : (
        /* Cards rather than a table. This gets read on a phone more often than
           on a desk, and a seven-column table on a phone is either a horizontal
           scroll or a lie about the font size. */
        <ul className="adm-list">
          {invitations.map((invitation) => {
            const status = invitationStatus(invitation);
            const response = byInvitation.get(invitation.id);

            return (
              <li key={invitation.id} className="adm-card">
                <div className="adm-card-top">
                  <h2 className="adm-card-name">
                    <Link href={`/admin/marriage/invitations/${invitation.id}`}>
                      {recipientLabel(invitation)}
                    </Link>
                  </h2>
                  <span className={`adm-badge adm-badge-${status}`}>
                    {status === "active"
                      ? "Live"
                      : status === "revoked"
                        ? "Revoked"
                        : "Expired"}
                  </span>
                </div>

                <dl className="adm-meta">
                  <div>
                    <dt>Type</dt>
                    <dd>{invitationTypeLabel(invitation.invitationType)}</dd>
                  </div>
                  <div>
                    <dt>Source</dt>
                    <dd>{invitation.introSource ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>Referred by</dt>
                    <dd>{invitation.referredBy ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>Created</dt>
                    <dd>{formatDate(invitation.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>Expires</dt>
                    <dd>{invitation.expiresAt ? formatDate(invitation.expiresAt) : "Never"}</dd>
                  </div>
                  <div>
                    <dt>Sent</dt>
                    <dd>{invitation.markedSentAt ? formatDate(invitation.markedSentAt) : "Not yet"}</dd>
                  </div>
                  <div>
                    <dt>Biodata</dt>
                    <dd>{invitation.biodataAccess ? "Allowed" : "No"}</dd>
                  </div>
                  <div>
                    <dt>Reply</dt>
                    <dd className={response && !response.withdrawnAt ? "adm-yes" : undefined}>
                      {responseSummary(response)}
                    </dd>
                  </div>
                </dl>

                {invitation.internalNotes ? (
                  <p className="adm-card-notes">{invitation.internalNotes}</p>
                ) : null}

                <InvitationRowActions
                  id={invitation.id}
                  revoked={status !== "active"}
                  markedSent={Boolean(invitation.markedSentAt)}
                />
              </li>
            );
          })}
        </ul>
      )}

      {/* Responses that arrived without a link, or whose link was deleted. */}
      {responses.some((response) => !response.invitationId) ? (
        <section className="adm-orphans">
          <h2 className="adm-h2">Wrote in without a link</h2>
          <ul className="adm-list">
            {responses
              .filter((response) => !response.invitationId)
              .map((response) => (
                <li key={response.id} className="adm-card">
                  <h3 className="adm-card-name">{response.firstName}</h3>
                  <dl className="adm-meta">
                    <div>
                      <dt>Reach via</dt>
                      <dd>{contactMethodLabel(response.contactMethod)}</dd>
                    </div>
                    <div>
                      <dt>At</dt>
                      <dd>{response.withdrawnAt ? "— withdrawn —" : response.contactValue}</dd>
                    </div>
                    <div>
                      <dt>Where</dt>
                      <dd>{response.generalLocation ?? "—"}</dd>
                    </div>
                    <div>
                      <dt>Arrived</dt>
                      <dd>{formatDate(response.createdAt)}</dd>
                    </div>
                  </dl>
                  {response.introduction && !response.withdrawnAt ? (
                    <p className="adm-card-notes">{response.introduction}</p>
                  ) : null}
                </li>
              ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
