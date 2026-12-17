import type { Metadata } from "next";
import { Cormorant_Garamond } from "next/font/google";

import WithdrawPanel from "@/components/marriage/invite/WithdrawPanel";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

/**
 * Withdrawing interest.
 *
 * The page renders the same regardless of whether the token matches anything —
 * it is only ever a button. Whether there was something to withdraw is
 * answered by the action, on a tap she made, so that the page itself is not an
 * oracle telling a stranger whether a given withdraw token is live.
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Withdraw",
  description: "A private link.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
};

export default async function WithdrawPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return (
    <div className={`mp ${cormorant.variable}`}>
      <main className="inv inv-connect">
        <WithdrawPanel token={token} />
      </main>
    </div>
  );
}
