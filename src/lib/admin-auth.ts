/**
 * Authentication for /admin.
 *
 * The site had no auth before this feature, and this is a single-operator
 * admin area — one person, Heran, on his own phone. So rather than introduce
 * an identity provider and a users table for an audience of one, it is a
 * passphrase plus a signed session cookie:
 *
 *   ADMIN_PASSWORD_HASH    PBKDF2-SHA256 of the passphrase (see scripts/)
 *   ADMIN_SESSION_SECRET   HMAC key for the session cookie
 *
 * Both are required. With either missing the admin area refuses every request
 * rather than defaulting open — a misconfigured deploy must not publish
 * Heran's notes about the women he has been introduced to.
 *
 * WHY WEB CRYPTO
 * --------------
 * `crypto.subtle` rather than node:crypto so this module runs unchanged in
 * middleware (the edge runtime), which is where the session cookie is checked
 * on every /admin request.
 *
 * WHAT THE COOKIE IS
 * ------------------
 *   <expiry-ms>.<base64url hmac-sha256(expiry-ms, secret)>
 *
 * It carries no identity because there is only one identity, and it is signed
 * so it cannot be minted or have its expiry extended in the browser. HttpOnly
 * keeps it away from scripts, SameSite=Lax keeps it off cross-site requests,
 * Secure keeps it off plaintext HTTP in production.
 */

export const SESSION_COOKIE = "hp_admin";

/** Eight hours. Long enough for an evening of introductions, short enough. */
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

const PBKDF2_ITERATIONS = 210_000;

const encoder = new TextEncoder();

function toBase64Url(bytes: ArrayBuffer): string {
  const binary = String.fromCharCode(...new Uint8Array(bytes));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/** Constant-time string comparison. */
function equal(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** True when both environment variables are present. */
export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD_HASH && process.env.ADMIN_SESSION_SECRET);
}

/* ------------------------------------------------------------- passphrase */

/**
 * Hashes a passphrase into the `pbkdf2.<iterations>.<salt>.<hash>` form that
 * ADMIN_PASSWORD_HASH holds. Used by scripts/admin-password.mjs.
 *
 * WHY DOTS AND NOT DOLLARS
 * ------------------------
 * The conventional spelling of this format is `$pbkdf2$...$...$`, and that is
 * what this used until it was tested end to end: `.env.local` is read by
 * dotenv with expansion enabled, so a `$210000` inside the value is
 * substituted away as an undefined shell variable and the hash silently
 * arrives mangled. The failure is particularly nasty — the admin page renders
 * normally, because the variable is still *set*, and every correct passphrase
 * is simply rejected.
 *
 * A dot cannot appear in base64url, so it separates the fields unambiguously
 * and survives .env files, Vercel's dashboard and a shell without quoting.
 */
export async function hashPassword(password: string, salt?: Uint8Array): Promise<string> {
  const saltBytes = salt ?? crypto.getRandomValues(new Uint8Array(16));

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      // @ts-expect-error -- BufferSource is correct at runtime; the DOM lib
      // types narrow `salt` more tightly than the implementation requires.
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    key,
    256,
  );

  return [
    "pbkdf2",
    PBKDF2_ITERATIONS,
    toBase64Url(saltBytes.buffer as ArrayBuffer),
    toBase64Url(bits),
  ].join(".");
}

/** Verifies a passphrase against ADMIN_PASSWORD_HASH. */
export async function verifyPassword(password: string): Promise<boolean> {
  const stored = process.env.ADMIN_PASSWORD_HASH;
  if (!stored) return false;

  const [scheme, iterations, salt, digest] = stored.split(".");
  if (scheme !== "pbkdf2" || !iterations || !salt || !digest) return false;

  /* A hash mangled by .env expansion loses its numeric field, which would
     otherwise become NaN iterations and fail in a way that looks like a wrong
     passphrase rather than a broken configuration. */
  if (!/^\d+$/.test(iterations)) {
    console.error(
      "[admin] ADMIN_PASSWORD_HASH is malformed. Regenerate it with `npm run admin:password`.",
    );
    return false;
  }

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      // @ts-expect-error -- see hashPassword().
      salt: fromBase64Url(salt),
      iterations: Number(iterations),
      hash: "SHA-256",
    },
    key,
    256,
  );

  return equal(toBase64Url(bits), digest);
}

/* ---------------------------------------------------------------- session */

async function signingKey(): Promise<CryptoKey> {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not set");

  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

export async function createSessionValue(
  now: Date = new Date(),
): Promise<{ value: string; maxAge: number }> {
  const expiry = now.getTime() + SESSION_MAX_AGE_SECONDS * 1000;
  const signature = await crypto.subtle.sign(
    "HMAC",
    await signingKey(),
    encoder.encode(String(expiry)),
  );

  return {
    value: `${expiry}.${toBase64Url(signature)}`,
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

/**
 * True when the cookie is well formed, correctly signed and unexpired.
 *
 * The signature is checked before the expiry so that a forged cookie and an
 * expired one take the same path out.
 */
export async function verifySessionValue(
  value: string | undefined,
  now: Date = new Date(),
): Promise<boolean> {
  if (!value || !isAdminConfigured()) return false;

  const separator = value.lastIndexOf(".");
  if (separator <= 0) return false;

  const expiry = value.slice(0, separator);
  const signature = value.slice(separator + 1);
  if (!/^\d{10,16}$/.test(expiry)) return false;

  let expected: string;
  try {
    expected = toBase64Url(
      await crypto.subtle.sign("HMAC", await signingKey(), encoder.encode(expiry)),
    );
  } catch {
    return false;
  }

  if (!equal(expected, signature)) return false;

  return Number(expiry) > now.getTime();
}

/** Cookie attributes shared by the set and clear paths. */
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}
