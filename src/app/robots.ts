import type { MetadataRoute } from "next";

import { AI_CRAWLERS, SITE_URL } from "@/lib/seo";

/**
 * Served at /robots.txt.
 *
 * Everything is public bar one path, so every crawler gets full access —
 * including the AI crawlers, which are named explicitly so their access does
 * not depend on each one's default behaviour. The /ai.txt companion states
 * the same thing in prose, and /llms.txt + /llms-full.txt are the
 * machine-readable content maps.
 *
 * /marriage is the exception. It is a personal introduction shared by link
 * rather than something to be found in a search result, so it is disallowed
 * here, omitted from the sitemap and the llms*.txt maps, and marked
 * noindex/nofollow in its own metadata. Disallow alone would not be enough —
 * a disallowed URL can still be indexed from an inbound link — which is why
 * the page-level robots directives carry the real weight.
 */
const PRIVATE_PATHS = ["/marriage"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: PRIVATE_PATHS },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
