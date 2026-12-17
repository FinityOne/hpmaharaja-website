import type { Metadata } from "next";

import LoginForm from "@/components/admin/LoginForm";
import { isAdminConfigured } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false, nocache: true },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const configured = isAdminConfigured();

  return (
    <main className="adm adm-login">
      <div className="adm-login-card">
        <p className="adm-eyebrow">hpmaharaja.com</p>
        <h1 className="adm-login-title">Admin</h1>

        {configured ? (
          <LoginForm next={next} />
        ) : (
          /* Shown only when the environment variables are missing, which is a
             local-development state. It explains the fix rather than leaving
             a passphrase box that can never succeed. */
          <div className="adm-notice">
            <p>
              <strong>Admin is not configured.</strong> Set{" "}
              <code>ADMIN_PASSWORD_HASH</code> and <code>ADMIN_SESSION_SECRET</code>,
              then restart.
            </p>
            <p>
              Generate the hash with <code>npm run admin:password</code>.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
