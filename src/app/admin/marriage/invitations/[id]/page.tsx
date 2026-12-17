import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import EditInvitationForm from "@/components/admin/EditInvitationForm";
import InvitationFields from "@/components/admin/InvitationFields";
import InvitationRowActions from "@/components/admin/InvitationRowActions";
import MessageComposer from "@/components/admin/MessageComposer";
import { requireAdmin } from "@/lib/admin-guard";
import { getStore } from "@/lib/invitations/store";
import {
  INVITATION_TYPES,
  contactMethodLabel,
  invitationStatus,
  recipientLabel,
} from "@/lib/invitations/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Invitation",
  robots: { index: false, follow: false, nocache: true },
};

/** Which platform the composer should open on, given the invitation type. */
function platformFor(type: string): string {
  switch (type) {
    case "instagram":
      return "Instagram";
    case "facebook":
      return "Facebook";
    case "matrimonial":
      return "Matrimonial site";
    case "family":
    case "mutual_friend":
      return "WhatsApp";
    default:
      return "Text message";
  }
}

export default async function InvitationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();

  const { id } = await params;
  const store = await getStore();
  const invitation = await store.findInvitationById(id);

  if (!invitation) notFound();

  const responses = (await store.listResponses()).filter(
    (response) => response.invitationId === invitation.id,
  );

  const status = invitationStatus(invitation);
  const typeMeta = INVITATION_TYPES.find((type) => type.id === invitation.invitationType);

  return (
    <main className="adm">
      <header className="adm-head">
        <p className="adm-eyebrow">
          <Link href="/admin/marriage/invitations">Invitations</Link> ·{" "}
          {recipientLabel(invitation)}
        </p>
        <h1 className="adm-h1">{recipientLabel(invitation)}</h1>
        <p className="adm-lede">
          <span className={`adm-badge adm-badge-${status}`}>
            {status === "active" ? "Live" : status === "revoked" ? "Revoked" : "Expired"}
          </span>{" "}
          {typeMeta?.label}
          {invitation.markedSentAt ? " · marked sent" : " · not marked sent"}
        </p>

        <InvitationRowActions
          id={invitation.id}
          revoked={status !== "active"}
          markedSent={Boolean(invitation.markedSentAt)}
        />
      </header>

      {/* Her reply, if she sent one. Above the editing form, because when
          there is one it is the reason he opened the page. */}
      {responses.length > 0 ? (
        <section className="adm-response">
          <h2 className="adm-h2">
            {responses.length === 1 ? "She wrote back" : "Replies"}
          </h2>
          {responses.map((response) => (
            <div key={response.id} className="adm-card">
              {response.withdrawnAt ? (
                <p className="adm-note">
                  <strong>Withdrawn</strong> on{" "}
                  {new Date(response.withdrawnAt).toLocaleDateString("en-US")}. Her
                  details have been removed, and they are scheduled for deletion.
                  Please don&rsquo;t contact her.
                </p>
              ) : (
                <>
                  <dl className="adm-meta">
                    <div>
                      <dt>Name</dt>
                      <dd>{response.firstName}</dd>
                    </div>
                    <div>
                      <dt>Reach via</dt>
                      <dd>{contactMethodLabel(response.contactMethod)}</dd>
                    </div>
                    <div>
                      <dt>At</dt>
                      <dd className="adm-yes">{response.contactValue}</dd>
                    </div>
                    <div>
                      <dt>Where</dt>
                      <dd>{response.generalLocation ?? "—"}</dd>
                    </div>
                    <div>
                      <dt>Good time</dt>
                      <dd>{response.preferredTime ?? "—"}</dd>
                    </div>
                    <div>
                      <dt>Arrived</dt>
                      <dd>{new Date(response.createdAt).toLocaleDateString("en-US")}</dd>
                    </div>
                  </dl>
                  {response.introduction ? (
                    <blockquote className="adm-quote">{response.introduction}</blockquote>
                  ) : null}
                </>
              )}
            </div>
          ))}
        </section>
      ) : null}

      <MessageComposer
        invitationId={invitation.id}
        defaultFirstName={invitation.recipientFirstName ?? ""}
        defaultContext={invitation.referredBy ?? invitation.introSource ?? ""}
        defaultPlatform={platformFor(invitation.invitationType)}
        savedDraft={invitation.savedDraft}
      />

      <section className="adm-edit">
        <h2 className="adm-h2">Invitation details</h2>
        <EditInvitationForm id={invitation.id}>
          <InvitationFields invitation={invitation} />
        </EditInvitationForm>
      </section>
    </main>
  );
}
