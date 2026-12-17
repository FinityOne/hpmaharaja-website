import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE, isAdminConfigured, verifySessionValue } from "@/lib/admin-auth";

/**
 * Two jobs, both of which have to happen before a page renders.
 *
 * 1. /admin is closed unless the request carries a valid session cookie. This
 *    is the outer gate, not the only one: every server action behind it calls
 *    requireAdmin() as well, because middleware protects *navigation* and an
 *    action invoked directly is not a navigation. Defence in depth is the
 *    point — if this file were deleted tomorrow, nothing would open up.
 *
 *    With ADMIN_PASSWORD_HASH or ADMIN_SESSION_SECRET missing the gate shuts
 *    rather than opens. A deploy that forgot its environment variables must
 *    not publish Heran's private notes.
 *
 * 2. Private pages are told, in headers, not to be indexed or cached. The
 *    invitation pages also carry a `noindex` meta tag from their own metadata
 *    export; the header is here as well because `X-Robots-Tag` is the one a
 *    crawler sees without executing or even fully parsing the document, and
 *    because it covers the biodata whether it is rendered or streamed.
 *
 *    `Cache-Control: private, no-store` keeps a personalised page out of the
 *    CDN, out of the browser's disk cache and off the back button after a
 *    shared phone changes hands.
 */

const PRIVATE_PREFIXES = ["/marriage/invite", "/marriage/connect", "/admin"];

function harden(response: NextResponse): NextResponse {
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet, noimageindex");
  response.headers.set("Cache-Control", "private, no-store, max-age=0, must-revalidate");
  /* A private link should not announce where it came from when she taps
     through to anything off-site. */
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    /* The login page itself has to stay reachable, or there is no way in. */
    const isLogin = pathname === "/admin/login";

    const authorized =
      isAdminConfigured() &&
      (await verifySessionValue(request.cookies.get(SESSION_COOKIE)?.value));

    if (!authorized && !isLogin) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      /* Where to land after signing in. Only ever a path on this site —
         `next` is read back through a strict check in the login action. */
      url.searchParams.set("next", pathname);
      return harden(NextResponse.redirect(url));
    }

    if (authorized && isLogin) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/marriage/invitations";
      url.search = "";
      return harden(NextResponse.redirect(url));
    }
  }

  const response = NextResponse.next();

  if (PRIVATE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return harden(response);
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/marriage/invite/:path*", "/marriage/connect/:path*"],
};
