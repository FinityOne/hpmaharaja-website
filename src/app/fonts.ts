import localFont from "next/font/local";

/**
 * The site's three families, self-hosted.
 *
 * WHY THESE ARE NOT `next/font/google`
 * ------------------------------------
 * They were, and it cost us a production build. `next/font/google` downloads
 * each face from fonts.gstatic.com *at build time*, so every build depended on
 * a third-party host answering sixteen requests. On 2026-12-16 one of those
 * requests failed on a cacheless rebuild and the whole build died with
 * `An error occurred in next/font: TypeError: Cannot read properties of null`
 * — a message that names no font and no fix. The same commit had built fine
 * minutes earlier and built fine minutes later, which is the signature of this
 * class of failure: it is not reproducible, so it reads as flakiness rather
 * than as a dependency you chose.
 *
 * Vercel's build cache normally hides the problem, which is the trap — the
 * builds that most need to succeed (a redeploy, a cache purge, a fresh
 * branch) are exactly the ones that skip the cache and re-fetch everything.
 *
 * The files beside this one are the same woff2 payloads Google was serving,
 * latin subset only, which is all the previous configuration asked for. Builds
 * now touch nothing but the filesystem.
 *
 * TO CHANGE A FAMILY OR ADD A WEIGHT
 * ----------------------------------
 * Do not add a `next/font/google` import back. Fetch the woff2 from the
 * fonts.googleapis.com css2 endpoint with a browser User-Agent (it serves
 * woff2 only to browsers that claim to support it), take the @font-face block
 * whose unicode-range starts at U+0000, and drop the file in this directory.
 * Request one style per query: Google emits italics first for some families,
 * which makes a multi-style response easy to mislabel.
 *
 * Inter and Cormorant Garamond are variable fonts, so one file covers a whole
 * weight range — `weight: "100 900"` is the axis, not a mistake. Cormorant's
 * axis stops at 700; the page only asks for 300–600.
 */

export const inter = localFont({
  src: [{ path: "./fonts/inter-variable.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-inter",
  display: "swap",
  /* next/font/google derived these automatically; for a local font they have
     to be stated, or the fallback metrics go unadjusted and text reflows when
     the real face lands. */
  fallback: ["system-ui", "-apple-system", "Segoe UI", "Helvetica Neue", "Arial"],
  adjustFontFallback: "Arial",
});

export const plexMono = localFont({
  src: [
    { path: "./fonts/plex-mono-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/plex-mono-500.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-plex-mono",
  display: "swap",
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
  adjustFontFallback: "Arial",
});

/**
 * The one serif on the site, used only by /marriage and /marriage/invite.
 *
 * Shared from here rather than declared in both pages: it was configured
 * twice, which meant two loader instances and two sets of build-time fetches
 * for one typeface.
 */
export const cormorant = localFont({
  src: [
    { path: "./fonts/cormorant-upright.woff2", weight: "300 700", style: "normal" },
    { path: "./fonts/cormorant-italic.woff2", weight: "300 700", style: "italic" },
  ],
  variable: "--font-cormorant",
  display: "swap",
  fallback: ["Cormorant Garamond", "Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});
