"use client";

import { useActionState, useState } from "react";
import { signInAction, signUpAction } from "@/lib/auth/actions";
import type { AuthFormState } from "@/lib/auth/forms";

const inputClass =
  "min-h-touch w-full rounded-button border border-line-strong bg-panel-raised px-3 text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none aria-invalid:border-warn";

const buttonClass =
  "inline-flex min-h-touch items-center justify-center rounded-button bg-accent px-5 font-semibold text-accent-fg hover:brightness-110 disabled:opacity-60";

const initialState: AuthFormState = {};

export function AuthForm({
  mode,
  next,
}: {
  mode: "sign-in" | "sign-up";
  next: string;
}) {
  const isSignUp = mode === "sign-up";
  const [state, formAction, pending] = useActionState(
    isSignUp ? signUpAction : signInAction,
    initialState,
  );
  // Controlled so a failed submit keeps the typed email. React resets the
  // rest of the form after a server action, which is what we want for password.
  const [email, setEmail] = useState("");
  const emailErrors = state.fieldErrors?.email;
  const passwordErrors = state.fieldErrors?.password;

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={emailErrors ? true : undefined}
          aria-describedby={emailErrors ? "email-error" : undefined}
          className={inputClass}
        />
        {emailErrors?.map((message) => (
          <p key={message} id="email-error" className="text-xs text-warn">
            {message}
          </p>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-medium">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          required
          aria-invalid={passwordErrors ? true : undefined}
          aria-describedby={passwordErrors ? "password-error" : undefined}
          className={inputClass}
        />
        {isSignUp ? (
          <p className="text-xs text-fg-muted">
            At least 8 characters. Any characters are fine.
          </p>
        ) : null}
        {passwordErrors?.map((message) => (
          <p key={message} id="password-error" className="text-xs text-warn">
            {message}
          </p>
        ))}
      </div>

      {state.error ? (
        <p
          role="alert"
          className="rounded-button border border-warn bg-warn-bg px-3 py-2 text-sm text-warn"
        >
          {state.error}
        </p>
      ) : null}

      <button type="submit" disabled={pending} className={buttonClass}>
        {pending
          ? isSignUp
            ? "Creating account…"
            : "Signing in…"
          : isSignUp
            ? "Create account"
            : "Sign in"}
      </button>
    </form>
  );
}
