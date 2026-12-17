"use client";

import { useState } from "react";

/**
 * Copy-to-clipboard with a confirmation that actually tells the truth.
 *
 * `navigator.clipboard` needs a secure context and can be refused outright, so
 * a failure is reported as a failure — the value is always on screen next to
 * the button to be copied by hand. A button that says "Copied" when nothing
 * was copied is worse than no button, because the next thing that happens is a
 * message sent with an empty link in it.
 */
export default function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  className = "adm-btn",
}: {
  value: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setState("copied");
        } catch {
          setState("failed");
        }
        window.setTimeout(() => setState("idle"), 2200);
      }}
    >
      {state === "copied" ? copiedLabel : state === "failed" ? "Copy by hand" : label}
    </button>
  );
}
