import type { MetadataRoute } from "next";

import { AI_CRAWLERS, SITE_URL } from "@/lib/seo";

/**
 * Served at /robots.txt.
 *
 * Everything public is public, so every crawler gets full access — including
 * the AI crawlers, which are named explicitly so their access does not depend
 * on each one's default behaviour. The /ai.txt companion states the same thing
 * in prose, and /llms.txt + /llms-full.txt are the machine-readable content
 * maps.
 *
 * The exceptions are the private surfaces added by the invitation system. A
 * robots rule is a request, not a control — the real protection is the token
 * check on the server, the `noindex` metadata on each page and the
 * `X-Robots-Tag` header set in src/middleware.ts. This is here so a
 * well-behaved crawler does not waste its time, and so a forwarded link never
 * turns into a search result.
 */
const PRIVATE_PATHS = ["/admin/", "/marriage/invite/", "/marriage/connect"];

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
