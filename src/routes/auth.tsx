import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Atmosphere } from "@/components/atmosphere";
import { absoluteUrl, NOINDEX } from "@/lib/seo";
import { MIN_PASSWORD_LENGTH, PasswordInput, PasswordMatch } from "@/components/password-input";

type Mode = "signin" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  component: Auth,
  validateSearch: (s: Record<string, unknown>): { mode?: Mode } => ({
    mode: s["mode"] === "signup" || s["mode"] === "forgot" ? s["mode"] : "signin",
  }),
  head: () => ({
    meta: [ NOINDEX,
      { title: "Sign In — Galpalipi" },
      { name: "description", content: "Sign in to read, save and publish horror stories on Galpalipi." },
      { property: "og:title", content: "Sign In — Galpalipi" },
      { property: "og:description", content: "Join the Galpalipi storytelling community." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: absoluteUrl("/auth") },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/auth") }],
  }),
});

const inputCls =
  "mt-1.5 h-11 w-full rounded-md border border-border bg-card px-4 text-sm outline-none placeholder:text-faint focus:border-accent/50";
const linkCls = "cursor-pointer text-xs text-accent underline-offset-2 hover:underline";

const COPY: Record<Mode, { eyebrow: string; title: string }> = {
  signin: { eyebrow: "Welcome back", title: "Come back in." },
  signup: { eyebrow: "Create your account", title: "Tell your story." },
  forgot: { eyebrow: "Password reset", title: "Forgot your password?" },
};

// The database adds a unique ending. Names in other scripts fall back to "reader".
const usernameFrom = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24) || "reader";

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="grain vignette relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-32">
      <Atmosphere />
      <div className="relative w-full max-w-sm">{children}</div>
    </div>
  );
}

function Auth() {
  const { mode = "signin" } = Route.useSearch();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  // Which email we just sent, if any
  const [sent, setSent] = useState<"confirm" | "reset" | null>(null);

  const go = (next: Mode) => void navigate({ to: "/auth", search: { mode: next } });

  useEffect(() => {
    setSent(null);
    setPassword("");
    setConfirm("");
  }, [mode]);

  const signUp = async () => {
    if (!name.trim()) { toast.error("Enter your name."); return; }
    if (password !== confirm) { toast.error("Passwords don't match."); return; }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { display_name: name.trim(), username: usernameFrom(name) },
      },
    });
    if (error) { toast.error(error.message); return; }
    // There is a session straight away when email confirmation is switched off
    if (data.session) void navigate({ to: "/" });
    else setSent("confirm");
  };

  const signIn = async () => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error?.code === "email_not_confirmed") { setSent("confirm"); return; }
    if (error) {
      toast.error(error.code === "invalid_credentials" ? "Wrong email or password." : error.message);
      return;
    }
    void navigate({ to: "/" });
  };

  const sendReset = async () => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) { toast.error(error.message); return; }
    setSent("reset");
  };

  const resendConfirmation = async () => {
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) toast.error(error.message);
    else toast("Email sent again.");
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <Shell>
        <div className="text-center">
          <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-green-100">
            <MailCheck className="size-8 text-green-600" />
          </div>
          <h1 className="font-display text-3xl leading-none">Check your inbox.</h1>
          <p className="mt-4 text-sm text-muted-foreground">
            {sent === "confirm" ? (
              <>
                Open the link we emailed to{" "}
                <span className="font-semibold text-foreground">{email}</span> to confirm your account.
                Already have an account? Sign in or reset your password instead.
              </>
            ) : (
              <>
                If <span className="font-semibold text-foreground">{email}</span> has an account, we've
                emailed a link to create a new password.
              </>
            )}
          </p>
          <p className="mt-2 text-xs text-faint">Can't find it? Check your spam folder.</p>
          <div className="mt-8 flex flex-col items-center gap-4">
            <Button
              variant="hero"
              size="lg"
              className="w-full"
              disabled={busy}
              onClick={() => void run(sent === "confirm" ? resendConfirmation : async () => setSent(null))}
            >
              {sent === "confirm" ? "Send the email again" : "Try again"}
            </Button>
            <button className={linkCls} onClick={() => { setSent(null); go("signin"); }}>
              Back to sign in
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  const isSignup = mode === "signup";
  const isForgot = mode === "forgot";

  return (
    <Shell>
      <p className="eyebrow">{COPY[mode].eyebrow}</p>
      <h1 className="mt-4 font-display text-4xl leading-none">{COPY[mode].title}</h1>
      {isForgot && (
        <p className="mt-3 text-sm text-muted-foreground">
          Enter your email and we'll send you a link to create a new password.
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run(isSignup ? signUp : isForgot ? sendReset : signIn);
        }}
        className="mt-8 space-y-4"
      >
        {isSignup && (
          <div>
            <Label htmlFor="name">Your name</Label>
            <input
              id="name"
              required
              maxLength={60}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
            <p className="mt-1 text-xs text-faint">Readers see this on your stories and blogs.</p>
          </div>
        )}
        <div>
          <Label htmlFor="email">Email</Label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={inputCls}
          />
        </div>
        {!isForgot && (
          <PasswordInput
            key={mode}
            id="password"
            label={isSignup ? `Password (at least ${MIN_PASSWORD_LENGTH} characters)` : "Password"}
            value={password}
            onChange={setPassword}
            autoComplete={isSignup ? "new-password" : "current-password"}
            minLength={isSignup ? MIN_PASSWORD_LENGTH : undefined}
          />
        )}
        {isSignup && (
          <>
            <PasswordInput
              id="confirm"
              label="Confirm password"
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
            />
            <PasswordMatch password={password} confirm={confirm} />
          </>
        )}
        <Button variant="hero" size="lg" className="w-full" type="submit" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          {isSignup ? "Create account" : isForgot ? "Send reset link" : "Sign in"}
        </Button>
      </form>

      <div className="mt-5 flex flex-col items-center gap-3">
        {mode === "signin" && (
          <button className={linkCls} onClick={() => go("forgot")}>
            Forgot your password?
          </button>
        )}
        <button
          onClick={() => go(mode === "signin" ? "signup" : "signin")}
          className="cursor-pointer text-xs text-muted-foreground hover:text-foreground"
        >
          {isSignup
            ? "Already have an account? Sign in"
            : isForgot
              ? "← Back to sign in"
              : "New here? Create an account"}
        </button>
      </div>
    </Shell>
  );
}
