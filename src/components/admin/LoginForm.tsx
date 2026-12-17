"use client";

import { useActionState } from "react";

import { signIn, type LoginState } from "@/app/admin/login/actions";

export default function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {
    status: "idle",
  });

  return (
    <form action={action} className="adm-login-form">
      {next ? <input type="hidden" name="next" value={next} /> : null}

      <label className="adm-field" htmlFor="password">
        <span className="adm-label">Passphrase</span>
        <input
          id="password"
          name="password"
          type="password"
          className="adm-input"
          autoComplete="current-password"
          autoFocus
          required
        />
      </label>

      {state.status === "error" ? (
        <p className="adm-error" role="alert">
          {state.message}
        </p>
      ) : null}

      <button type="submit" className="adm-btn adm-btn-solid" disabled={pending}>
        {pending ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}
