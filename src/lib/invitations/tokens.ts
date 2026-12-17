import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Invitation tokens.
 *
 * A token is 32 bytes from the OS CSPRNG, base64url-encoded into 43
 * characters — roughly 256 bits of entropy, which is not guessable and not
 * brute-forceable at any rate a web server could be made to serve.
 *
 * WHAT IS STORED
 * --------------
 * Only `sha256(token)`, hex encoded. The raw token exists in exactly two
 * places: the link Heran copies, and the URL the recipient opens. A database
 * dump therefore cannot be turned back into a set of working links.
 *
 * SHA-256 with no salt and no stretching is the right primitive here,
 * unlike for passwords: the input is already 256 bits of uniform randomness,
 * so there is no dictionary to attack and nothing for a slow hash to buy.
 * A per-row salt would also make lookup-by-token a table scan.
 *
 * WHAT IS NOT IN THE URL
 * ----------------------
 * Nothing but the token. No name, no handle, no referrer, no type. The link
 * is opaque, so forwarding it leaks nothing about who it was for, and the
 * token cannot be read to reconstruct any of the details behind it.
 */

/** Characters a base64url token can contain. Used to reject junk early. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,64}$/;

export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/**
 * Cheap shape check before the token is ever used as a lookup key.
 *
 * This is an availability measure, not a security one: it means a crawler
 * hitting /marriage/invite/favicon.ico is answered from memory instead of
 * costing a database round trip.
 */
export function isWellFormedToken(token: string): boolean {
  return TOKEN_PATTERN.test(token);
}

/** Constant-time comparison of two hex digests of equal length. */
export function hashesEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}
