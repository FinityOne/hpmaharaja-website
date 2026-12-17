import type { Metadata } from "next";
import { Cormorant_Garamond } from "next/font/google";

import ConnectForm from "@/components/marriage/invite/ConnectForm";
import { authorizeToken } from "@/lib/invitations/access";
import {
  CONNECT_EYEBROW,
  CONNECT_HEADING,
  CONNECT_LEDE,
} from "@/lib/invitations/content";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

/**
 * Expressing interest.
 *
 * Reachable with or without a token. With one — the ordinary path, arriving
 * from an invitation — the greeting uses her name and the response is filed
 * against the invitation it came from. Without one, the form still works:
 * somebody who found /marriage by themselves and would like to say hello
 * should not be turned away for lacking a link.
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Starting a conversation",
  description: "A private form.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export default async function ConnectPage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string }>;
}) {
  const { t } = await searchParams;

  /* The token is authorized here only to decide whether to greet her by name
     and whether to pass it to the form. An invalid one is simply dropped —
     the form itself re-authorizes on submit, so nothing is trusted twice. */
  const result = t ? await authorizeToken(t) : null;
  const invitation = result?.ok ? result.invitation : null;
  const token = result?.ok ? t : undefined;

  return (
    <div className={`mp ${cormorant.variable}`}>
      <main className="inv inv-connect">
        <header className="inv-connect-head">
          <p className="mp-eyebrow">{CONNECT_EYEBROW}</p>
          <h1 className="inv-connect-heading">
            {invitation?.recipientFirstName
              ? `Good to hear from you, ${invitation.recipientFirstName}.`
              : CONNECT_HEADING}
          </h1>
          <p className="inv-lede">{CONNECT_LEDE}</p>
        </header>

        <ConnectForm token={token} />
      </main>
    </div>
  );
}
