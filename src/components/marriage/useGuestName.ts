"use client";

import { useEffect, useState } from "react";

import { GUEST_PARAMS, sanitizeGuestName } from "@/lib/marriage";

/**
 * Her name, read from the URL after mount.
 *
 * Deliberately not `useSearchParams`: reading the query during render would
 * force `/marriage` out of static generation (or demand a Suspense boundary
 * around half the page), and the greeting is a personal touch, not content
 * that needs to be in the server-rendered HTML. Reading it in an effect
 * keeps the page static and keeps crawlers looking at the real page rather
 * than at a greeting addressed to nobody.
 *
 * `ready` turns true once the query has actually been read, which is the
 * difference between "this link carries no name" and "we have not looked
 * yet". The gate needs that distinction, so a personalized link never
 * flashes the nameless greeting on its way to her name.
 */
export function useGuestLink(): { name: string; ready: boolean } {
  const [state, setState] = useState({ name: "", ready: false });

  useEffect(() => {
    let name = "";
    try {
      const params = new URLSearchParams(window.location.search);
      for (const key of GUEST_PARAMS) {
        const found = sanitizeGuestName(params.get(key));
        if (found) {
          name = found;
          break;
        }
      }
    } catch {
      /* A malformed query string is not worth breaking the page over. */
    }
    setState({ name, ready: true });
  }, []);

  return state;
}

/**
 * Returns "" until mount, and "" whenever the link carries no usable name.
 */
export default function useGuestName(): string {
  return useGuestLink().name;
}
