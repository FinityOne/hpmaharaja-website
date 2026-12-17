import type { Metadata } from "next";
import Link from "next/link";

import InvitationFields from "@/components/admin/InvitationFields";
import NewInvitationForm from "@/components/admin/NewInvitationForm";
import { requireAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New invitation",
  robots: { index: false, follow: false, nocache: true },
};

/** Ninety days out, as a yyyy-mm-dd default for the expiry field. */
function defaultExpiry(): string {
  const date = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

export default async function NewInvitationPage() {
  await requireAdmin();

  return (
    <main className="adm">
      <header className="adm-head">
        <p className="adm-eyebrow">
          <Link href="/admin/marriage/invitations">Invitations</Link> · New
        </p>
        <h1 className="adm-h1">Generate an invitation</h1>
        <p className="adm-lede">
          Only the type is required. A first name makes the greeting personal;
          everything else is yours to keep track of.
        </p>
      </header>

      <NewInvitationForm>
        <InvitationFields defaultExpiry={defaultExpiry()} />
      </NewInvitationForm>
    </main>
  );
}
