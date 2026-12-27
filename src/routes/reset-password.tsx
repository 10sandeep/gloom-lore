import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Atmosphere } from "@/components/atmosphere";
import { NOINDEX } from "@/lib/seo";
import { MIN_PASSWORD_LENGTH, PasswordInput, PasswordMatch } from "@/components/password-input";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
  head: () => ({
    meta: [ NOINDEX,{ title: "Set New Password — Galpalipi" }],
  }),
});

function ResetPasswordPage() {
  const navigate = useNavigate();

  // "ready" = Supabase fired PASSWORD_RECOVERY, session is active
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Supabase parses the URL hash (#access_token=...) and emits PASSWORD_RECOVERY
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) {
        setReady(true);
        setChecking(false);
      }
    });

    // Also check existing session (user may have already established it)
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setReady(true);
      }
      setChecking(false);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const updatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) {
      toast.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirm) { toast.error("Passwords don't match."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setDone(true);
    setTimeout(() => navigate({ to: "/" }), 2500);
  };

  /* ── Loading ── */
  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-faint" />
      </div>
    );
  }

  /* ── Invalid / expired link ── */
  if (!ready) {
    return (
      <div className="grain vignette relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-32">
        <Atmosphere />
        <div className="relative max-w-sm w-full text-center">
          <h1 className="font-display text-3xl leading-none">Link expired or invalid.</h1>
          <p className="mt-4 text-sm text-muted-foreground">
            This reset link has expired or was already used. Request a new one below.
          </p>
          <Button variant="hero" size="lg" className="mt-8" onClick={() => void navigate({ to: "/auth", search: { mode: "forgot" } })}>
            Send a new link
          </Button>
        </div>
      </div>
    );
  }

  /* ── Success ── */
  if (done) {
    return (
      <div className="grain vignette relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-32">
        <Atmosphere />
        <div className="relative max-w-sm w-full text-center">
          <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-green-100">
            <CheckCircle2 className="size-8 text-green-600" />
          </div>
          <h1 className="font-display text-3xl leading-none">Password updated!</h1>
          <p className="mt-4 text-sm text-muted-foreground">
            Your new password is set. Redirecting you to the home page…
          </p>
        </div>
      </div>
    );
  }

  /* ── New password form ── */
  return (
    <div className="grain vignette relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-32">
      <Atmosphere />
      <div className="relative w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl bg-accent/10 ring-1 ring-accent/20">
            <KeyRound className="size-5 text-accent" />
          </div>
          <div>
            <p className="eyebrow text-[10px]">Account security</p>
            <h1 className="font-display text-2xl leading-none">Set new password</h1>
          </div>
        </div>

        <form onSubmit={updatePassword} className="space-y-4">
          <PasswordInput
            id="new-password"
            label={`New password (at least ${MIN_PASSWORD_LENGTH} characters)`}
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
          />
          <PasswordInput
            id="confirm-password"
            label="Confirm new password"
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
          />
          <PasswordMatch password={password} confirm={confirm} />

          <Button
            variant="hero"
            size="lg"
            className="w-full"
            type="submit"
            disabled={busy || password !== confirm || password.length < MIN_PASSWORD_LENGTH}
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
            Update Password
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-faint">
          Remember your password?{" "}
          <button
            onClick={() => void navigate({ to: "/auth", search: { mode: "signin" } })}
            className="text-accent underline-offset-2 hover:underline"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
