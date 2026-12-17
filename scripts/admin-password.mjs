#!/usr/bin/env node
/**
 * Generates the two environment variables the admin area needs.
 *
 *   npm run admin:password
 *
 * Prompts for a passphrase (without echoing it), prints ADMIN_PASSWORD_HASH
 * and a fresh ADMIN_SESSION_SECRET, and writes nothing anywhere. Paste them
 * into .env.local for development, or into the Vercel project's environment
 * variables for production.
 *
 * The passphrase is read from the terminal rather than taken as an argument so
 * it does not end up in the shell history or in the process list.
 *
 * The hashing is deliberately duplicated here rather than imported from
 * src/lib/admin-auth.ts: that module is TypeScript compiled by Next, and a
 * setup script that needs a build step before it can set up the build is a
 * script nobody runs.
 *
 * The format is `pbkdf2.<iterations>.<salt>.<hash>`, with a 16-byte salt, a
 * 32-byte derived key and unpadded base64url throughout. Dots rather than the
 * conventional dollar signs, because dotenv expands `$210000` inside a
 * .env.local value and mangles the hash — see the note in
 * src/lib/admin-auth.ts. Change any of this here and `verifyPassword()` stops
 * accepting the hashes this prints, so change both together.
 */

import { createInterface } from "node:readline";
import { pbkdf2, randomBytes } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(pbkdf2);

const ITERATIONS = 210_000;

function base64url(buffer) {
  return buffer.toString("base64url");
}

async function prompt(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });

  /* Suppress echo so the passphrase is not left on screen. */
  const onData = () => {
    rl.output.write("[2K[200D" + question);
  };
  rl.output.write(question);
  rl.input.on("data", onData);

  try {
    return await new Promise((resolve) => {
      rl.question("", (answer) => resolve(answer));
    });
  } finally {
    rl.input.off("data", onData);
    rl.output.write("\n");
    rl.close();
  }
}

const passphrase = (await prompt("Admin passphrase: ")).trim();

if (passphrase.length < 12) {
  console.error(
    "\nToo short. Use at least 12 characters — this is the only thing standing\n" +
      "between a stranger and your private notes.",
  );
  process.exit(1);
}

const salt = randomBytes(16);
const hash = await derive(passphrase, salt, ITERATIONS, 32, "sha256");

const value = ["pbkdf2", ITERATIONS, base64url(salt), base64url(hash)].join(".");

console.log("\nAdd these to .env.local (development) or to Vercel (production):\n");
console.log(`ADMIN_PASSWORD_HASH="${value}"`);
console.log(`ADMIN_SESSION_SECRET="${randomBytes(32).toString("base64url")}"`);
console.log(
  "\nADMIN_SESSION_SECRET signs the admin session cookie. Changing it signs\n" +
    "everyone out, which is the fastest way to end every session at once.\n",
);
