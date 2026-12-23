import type { Metadata } from "next";

import ReceiptBuilder from "@/components/receipts/ReceiptBuilder";

/**
 * /receipts — a private utility, not part of the site.
 *
 * "Unlisted" here means three things, all of which have to stay true: it is
 * absent from the navbar, absent from `sitemap.ts`, and absent from the
 * `llms*.txt` content maps, on top of the `noindex, nofollow` below. The one
 * place that points at it is the utility row at the foot of the sitewide
 * footer, added on purpose so the tool can be reached without typing the URL;
 * that link carries `rel="nofollow"` and the page itself is still `noindex`.
 *
 * Do not add this route to the sitemap or the nav when adding future routes
 * there; the usual "a new route goes in both" rule does not apply to it.
 */
export const metadata: Metadata = {
  title: "Receipts",
  description: "A private receipt builder.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
};

export default function ReceiptsPage() {
  return (
    <main className="rc-page">
      <header className="rc-page-head">
        <div>
          <p className="label">Private tool · not listed</p>
          <h1 className="rc-title display">Receipts</h1>
          <p className="rc-lede">
            Fill in what you have — every field is optional, and anything left
            blank is dropped rather than printed empty. The receipt on the right
            updates as you type; print it or save it as a PDF when it reads
            right.
          </p>
        </div>
        <span className="rc-mark" aria-hidden="true">
          HP
        </span>
      </header>

      <ReceiptBuilder />
    </main>
  );
}
