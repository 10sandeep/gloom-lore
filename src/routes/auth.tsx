import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Atmosphere } from "@/components/atmosphere";

export const Route = createFileRoute("/auth")({
  component: Auth,
  validateSearch: (s: Record<string, unknown>) => ({
    mode: s["mode"] === "signup" ? ("signup" as const) : ("signin" as const),
  }),
  head: () => ({
    meta: [
      { title: "Sign In — Galpalipi" },
      { name: "description", content: "Sign in to read, save and publish horror stories on Galpalipi." },
      { property: "og:title", content: "Sign In — Galpalipi" },
      { property: "og:description", content: "Join the Galpalipi storytelling community." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/auth" },
    ],
    links: [{ rel: "canonical", href: "/auth" }],
  }),
});

const inputCls =
  "h-11 w-full rounded-md border border-border bg-card px-4 text-sm outline-none placeholder:text-faint focus:border-accent/50";

function Auth() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();

  const [isSignup, setIsSignup] = useState(mode === "signup");
  const [isForgot, setIsForgot] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  /* ── Sign in / Sign up ── */
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (isSignup) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      setBusy(false);
      if (error) { toast(error.message); return; }
      toast("Check your email to confirm your account.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) { toast(error.message); return; }
      void navigate({ to: "/" });
    }
  };

  /* ── Forgot password ── */
  const sendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) { toast("Enter your email address."); return; }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setForgotSent(true);
  };

  /* ── Forgot success screen ── */
  if (forgotSent) {
    return (
      <div className="grain vignette relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-32">
        <Atmosphere />
        <div className="relative w-full max-w-sm text-center">
          <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-green-100">
            <CheckCircle2 className="size-8 text-green-600" />
          </div>
          <h1 className="font-display text-3xl leading-none">Check your inbox.</h1>
          <p className="mt-4 text-sm text-muted-foreground">
            We sent a password reset link to{" "}
            <span className="font-semibold text-foreground">{email}</span>.
            Click the link in the email to set a new password.
          </p>
          <p className="mt-2 text-xs text-faint">
            Didn't receive it? Check your spam folder, or{" "}
            <button
              onClick={() => setForgotSent(false)}
              className="text-accent underline-offset-2 hover:underline"
            >
              try again
            </button>.
          </p>
          <Button
            variant="veil"
            className="mt-8"
            onClick={() => { setIsForgot(false); setForgotSent(false); }}
          >
            Back to sign in
          </Button>
        </div>
      </div>
    );
  }

  /* ── Forgot password form ── */
  if (isForgot) {
    return (
      <div className="grain vignette relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-32">
        <Atmosphere />
        <div className="relative w-full max-w-sm">
          <p className="eyebrow">Password reset</p>
          <h1 className="mt-4 font-display text-4xl leading-none">Forgot your password?</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Enter your email and we'll send you a link to set a new one.
          </p>

          <form onSubmit={sendReset} className="mt-8 space-y-3">
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="h-11 w-full rounded-md border border-border bg-card pl-10 pr-4 text-sm outline-none placeholder:text-faint focus:border-accent/50"
              />
            </div>
            <Button variant="hero" size="lg" className="w-full" type="submit" disabled={busy}>
              {busy ? "Sending…" : "Send reset link"}
            </Button>
          </form>

          <button
            onClick={() => setIsForgot(false)}
            className="mt-6 cursor-pointer text-xs text-muted-foreground hover:text-foreground"
          >
            ← Back to sign in
          </button>
        </div>
      </div>
    );
  }

  /* ── Sign in / Sign up form ── */
  return (
    <div className="grain vignette relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-32">
      <Atmosphere />
      <div className="relative w-full max-w-sm">
        <p className="eyebrow">{isSignup ? "Start writing" : "Welcome back"}</p>
        <h1 className="mt-4 font-display text-4xl leading-none">
          {isSignup ? "Tell your story." : "Come back in."}
        </h1>

        <form onSubmit={submit} className="mt-8 space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className={inputCls}
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className={inputCls}
          />
          <Button variant="hero" size="lg" className="w-full" type="submit" disabled={busy}>
            {isSignup ? "Create account" : "Sign in"}
          </Button>
        </form>

        <div className="mt-5 flex flex-col items-center gap-3">
          {!isSignup && (
            <button
              onClick={() => { setIsForgot(true); setEmail(""); }}
              className="cursor-pointer text-xs text-accent hover:underline underline-offset-2"
            >
              Forgot your password?
            </button>
          )}
          <button
            onClick={() => setIsSignup((v) => !v)}
            className="cursor-pointer text-xs text-muted-foreground hover:text-foreground"
          >
            {isSignup ? "Already have an account? Sign in" : "New here? Create an account"}
          </button>
        </div>
      </div>
    </div>
  );
}
