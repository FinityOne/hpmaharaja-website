import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { SESSION_COOKIE, isAdminConfigured, verifySessionValue } from "./admin-auth";

/**
 * The inner gate.
 *
 * `src/middleware.ts` keeps unauthenticated *navigation* out of /admin. This
 * is what every admin page and every admin server action calls, because a
 * server action is not a navigation: it is a POST to an endpoint whose id is
 * embedded in the page bundle, and middleware's matcher is not a substitute
 * for checking the session where the work actually happens.
 *
 * So both exist, and either alone would be sufficient. That is the point.
 */

export async function isAdmin(): Promise<boolean> {
  if (!isAdminConfigured()) return false;
  const store = await cookies();
  return verifySessionValue(store.get(SESSION_COOKIE)?.value);
}

/** Redirects to the login page unless the caller is authenticated. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

/**
 * For server actions, where a redirect mid-mutation is confusing and a thrown
 * error is the honest outcome. The message is deliberately bland — an
 * unauthenticated caller learns only that it did not work.
 */
export async function assertAdmin(): Promise<void> {
  if (!(await isAdmin())) throw new Error("Not authorized.");
}
