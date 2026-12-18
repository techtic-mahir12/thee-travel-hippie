import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useState, type FormEvent } from "react";

import * as api from "../api";
import { useCollectStamp } from "../hooks/useCollectStamp";
import { keys, useRefreshSession } from "../hooks/data";
import type { Location } from "../types";
import { useUI } from "../state/store";
import { Button } from "./Button";
import { Sheet } from "./Sheet";

const fieldClass =
  "mt-1.5 block min-h-12 w-full rounded-card border-2 border-ink/25 bg-white px-4 py-2.5 text-base text-ink " +
  "placeholder:text-ink-soft/70 transition-colors focus:border-ink aria-[invalid=true]:border-primary-deep";

function Field({
  label,
  hint,
  error,
  ...input
}: { label: string; hint?: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="font-display text-base font-semibold">
        {label}
      </label>
      <input
        id={id}
        className={fieldClass}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...input}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="mt-1 text-sm font-medium text-primary-deep">
          {error}
        </p>
      )}
    </div>
  );
}

/** Sign up / sign in (screen 6). Mounted once in App. Keeps a guest's pending stamp and collects it on success. */
export function AuthSheet() {
  const mode = useUI((s) => s.authSheet);
  const closeAuth = useUI((s) => s.closeAuth);
  const openAuth = useUI((s) => s.openAuth);
  const pending = useUI((s) => s.pendingStamp);
  const qc = useQueryClient();
  const refresh = useRefreshSession();
  const { run } = useCollectStamp();

  const open = mode !== "closed";
  const isSignup = mode !== "signin";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; conflict: boolean } | null>(null);

  // Fresh form each time the sheet opens or flips mode.
  useEffect(() => {
    setError(null);
    setTouched(false);
    setBusy(false);
    if (!open) setPassword("");
  }, [open, mode]);

  const emailBad = touched && !/^\S+@\S+\.\S+$/.test(email.trim());
  const passwordBad = touched && isSignup && password.length < 8;
  const nameBad = touched && isSignup && !name.trim();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim()) || (isSignup && (password.length < 8 || !name.trim())) || !password) return;
    setBusy(true);
    try {
      if (isSignup) await api.signUp({ email: email.trim(), password, display_name: name.trim() });
      else await api.signIn({ email: email.trim(), password });
    } catch (err) {
      const status = err instanceof api.ApiError ? err.status : 0;
      setError({
        text:
          status === 422
            ? "That email or password does not look right. Check both and try again."
            : err instanceof Error
              ? err.message
              : "Something went wrong. Try again.",
        conflict: status === 409,
      });
      setBusy(false);
      return;
    }
    const ui = useUI.getState();
    const stamp = ui.pendingStamp;
    refresh();
    ui.closeAuth();
    ui.setPendingStamp(null);
    setBusy(false);
    setPassword("");
    if (stamp) {
      // The guest stamp is kept: collect it now that there is an account.
      void run({ id: stamp.locationId, slug: stamp.locationSlug, name: stamp.locationName, stamp_art: qc.getQueryData<Location>(keys.location(stamp.locationSlug))?.stamp_art ?? `stamp-${stamp.locationSlug}` });
    }
  }

  const switchTo = (m: "signup" | "signin") => openAuth(m);

  return (
    <Sheet open={open} label={isSignup ? "Sign up" : "Sign in"} onClose={closeAuth}>
      <div className="flex gap-1 rounded-pill bg-paper-deep p-1" role="group" aria-label="Choose how to continue">
        {(["signup", "signin"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchTo(m)}
            aria-pressed={mode === m}
            className={`min-h-11 flex-1 rounded-pill px-4 font-display text-base font-semibold transition-colors ${
              mode === m ? "bg-ink text-paper shadow-paper" : "text-ink hover:bg-white/60"
            }`}
          >
            {m === "signup" ? "New here" : "I have an account"}
          </button>
        ))}
      </div>

      <h2 className="mt-5 text-xl font-semibold">{isSignup ? "Make an account to keep your stamps" : "Welcome back"}</h2>
      <p className="mt-1.5 text-base text-ink-soft">
        {pending
          ? isSignup
            ? `Your ${pending.locationName} stamp is saved for you. Make an account and it goes straight in your passport.`
            : `Sign in and your ${pending.locationName} stamp goes straight in your passport.`
          : isSignup
            ? "Your passport follows you on any device."
            : "Pick up your passport where you left off."}
      </p>

      <form onSubmit={submit} noValidate className="mt-5 space-y-4">
        {isSignup && (
          <Field
            label="Name"
            name="name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={nameBad ? "Tell us what to call you." : undefined}
          />
        )}
        <Field
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={emailBad ? "Enter an email like name@example.com." : undefined}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint={isSignup ? "At least 8 characters." : undefined}
          error={passwordBad ? "Use at least 8 characters." : undefined}
        />

        {error && (
          <div role="alert" className="rounded-card bg-primary/15 px-4 py-3 text-base font-medium text-ink">
            <p>{error.text}</p>
            {error.conflict && (
              <button
                type="button"
                onClick={() => switchTo("signin")}
                className="mt-2 min-h-11 font-display font-semibold text-primary-deep underline underline-offset-4"
              >
                Switch to sign in
              </button>
            )}
          </div>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? (isSignup ? "Creating account..." : "Signing in...") : isSignup ? "Create account" : "Sign in"}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-sm text-ink-soft" aria-hidden="true">
        <span className="h-px flex-1 bg-ink/20" />
        or
        <span className="h-px flex-1 bg-ink/20" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" disabled aria-label="Google, coming soon" className="flex-col gap-0 py-2 leading-tight">
          <span>Google</span>
          <span className="text-sm font-normal text-ink-soft">coming soon</span>
        </Button>
        <Button variant="secondary" disabled aria-label="Apple, coming soon" className="flex-col gap-0 py-2 leading-tight">
          <span>Apple</span>
          <span className="text-sm font-normal text-ink-soft">coming soon</span>
        </Button>
      </div>

      <button
        type="button"
        onClick={closeAuth}
        className="mx-auto mt-4 block min-h-11 px-4 font-display text-base font-semibold text-ink-soft underline underline-offset-4"
      >
        Not now
      </button>
    </Sheet>
  );
}
