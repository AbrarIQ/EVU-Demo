"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

const initialState: LoginState = {};

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--series-1)] text-lg font-bold text-white">
            EV
          </div>
          <h1 className="text-2xl font-semibold">EVU Ventures</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Team hub — attendance, contributions &amp; analytics
          </p>
        </div>

        <form
          action={formAction}
          className="rounded-2xl border border-hairline bg-surface p-6 shadow-sm"
        >
          <label className="block text-sm font-medium" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="mt-1 mb-4 w-full rounded-lg border border-hairline bg-white px-3 py-2 text-sm outline-none focus:border-[var(--series-1)]"
            placeholder="you@evuventures.com"
          />

          <label className="block text-sm font-medium" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="mt-1 w-full rounded-lg border border-hairline bg-white px-3 py-2 text-sm outline-none focus:border-[var(--series-1)]"
            placeholder="••••••••"
          />

          {state.error && (
            <p className="mt-3 text-sm text-[var(--status-critical)]" role="alert">
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="mt-5 w-full rounded-lg bg-[var(--series-1)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="mt-4 rounded-xl border border-hairline bg-surface p-4 text-xs text-ink-secondary">
          <p className="font-semibold text-foreground">Demo logins (password: evu2026)</p>
          <p className="mt-1">C-Suite: ceo@evuventures.com</p>
          <p>Manager: priya@evuventures.com</p>
          <p>Member: alex@evuventures.com</p>
        </div>
      </div>
    </main>
  );
}
