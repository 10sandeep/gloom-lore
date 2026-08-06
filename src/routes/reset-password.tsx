import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Atmosphere } from "@/components/atmosphere";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
  head: () => ({
    meta: [{ title: "Set New Password — Galpalipi" }],
  }),
});

function ResetPasswordPage() {
  const navigate = useNavigate();

  // "ready" = Supabase fired PASSWORD_RECOVERY, session is active
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showCf, setShowCf] = useState(false);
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
    if (password.length < 6) { toast.error("Password must be at least 6 characters."); return; }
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
            This reset link has expired or was already used. Request a new one from the sign-in page.
          </p>
          <Button variant="hero" size="lg" className="mt-8" onClick={() => void navigate({ to: "/" })}>
            Back to sign in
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

        <form onSubmit={updatePassword} className="space-y-3">
          {/* New password */}
          <div className="relative">
            <input
              type={showPw ? "text" : "password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="h-11 w-full rounded-md border border-border bg-card px-4 pr-10 text-sm outline-none placeholder:text-faint focus:border-accent/50"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-faint hover:text-foreground"
            >
              {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>

          {/* Confirm password */}
          <div className="relative">
            <input
              type={showCf ? "text" : "password"}
              required
              minLength={6}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Confirm new password"
              className="h-11 w-full rounded-md border border-border bg-card px-4 pr-10 text-sm outline-none placeholder:text-faint focus:border-accent/50"
            />
            <button
              type="button"
              onClick={() => setShowCf((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-faint hover:text-foreground"
            >
              {showCf ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>

          {/* Match indicator */}
          {confirm.length > 0 && (
            <p className={`text-xs ${password === confirm ? "text-green-600" : "text-destructive"}`}>
              {password === confirm ? "✓ Passwords match" : "✗ Passwords don't match"}
            </p>
          )}

          <Button
            variant="hero"
            size="lg"
            className="w-full"
            type="submit"
            disabled={busy || password !== confirm || password.length < 6}
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
            Update Password
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-faint">
          Remember your password?{" "}
          <button
            onClick={() => void navigate({ to: "/" })}
            className="text-accent underline-offset-2 hover:underline"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
