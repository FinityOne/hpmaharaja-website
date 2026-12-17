"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { withdrawInterest } from "@/app/marriage/connect/actions";
import {
  CONNECT_WITHDRAWN_BODY,
  CONNECT_WITHDRAWN_HEADING,
  CONNECT_WITHDRAW_BUTTON,
  CONNECT_WITHDRAW_MISSING_BODY,
  CONNECT_WITHDRAW_MISSING_HEADING,
} from "@/lib/invitations/content";

/**
 * The withdraw screen.
 *
 * Deliberately a button rather than a link that acts on load: a withdraw URL
 * sitting in an inbox gets prefetched by scanners and preview bots, and
 * nobody's interest should be withdrawn by a link checker. It is also why the
 * action is a POST-shaped server action rather than a GET route.
 *
 * One tap, no confirmation dialog, no "are you sure", no reason box. She has
 * already decided; asking again is a dark pattern wearing a politeness
 * costume.
 */
export default function WithdrawPanel({ token }: { token: string }) {
  const [done, setDone] = useState<null | "ok" | "missing">(null);
  const [pending, startTransition] = useTransition();

  if (done) {
    return (
      <section className="inv-done" aria-live="polite">
        <h1 className="inv-done-heading">
          {done === "ok" ? CONNECT_WITHDRAWN_HEADING : CONNECT_WITHDRAW_MISSING_HEADING}
        </h1>
        <p className="inv-done-para">
          {done === "ok" ? CONNECT_WITHDRAWN_BODY : CONNECT_WITHDRAW_MISSING_BODY}
        </p>
        <Link href="/" className="mp-btn mp-btn-ghost inv-btn">
          Close
        </Link>
      </section>
    );
  }

  return (
    <section className="inv-done">
      <h1 className="inv-done-heading">Withdraw your interest?</h1>
      <p className="inv-done-para">
        This removes your details and Heran won&rsquo;t get in touch. You
        don&rsquo;t owe anybody an explanation, and none is recorded.
      </p>
      <button
        type="button"
        className="mp-btn mp-btn-solid inv-btn"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await withdrawInterest(token);
            setDone(result.ok ? "ok" : "missing");
          })
        }
      >
        {pending ? "Withdrawing…" : CONNECT_WITHDRAW_BUTTON}
      </button>
    </section>
  );
}
