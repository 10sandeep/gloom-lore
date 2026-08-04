import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Atmosphere } from "@/components/atmosphere";

export const Route = createFileRoute("/auth")({
  component: Auth,
  validateSearch: (s: Record<string, unknown>) => ({
    mode: s['mode'] === "signup" ? ("signup" as const) : ("signin" as const),
  }),
  head: () => ({
    meta: [
      { title: "Sign In — Nocturne" },
      { name: "description", content: "Sign in to read, save and publish horror stories on Nocturne." },
      { property: "og:title", content: "Sign In — Nocturne" },
      { property: "og:description", content: "Join the Nocturne storytelling community." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/auth" },
    ],
    links: [{ rel: "canonical", href: "/auth" }],
  }),
});

function Auth() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(mode === "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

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
      if (error) {
        toast(error.message);
        return;
      }
      toast("Check your email to confirm your account.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) {
        toast(error.message);
        return;
      }
      void navigate({ to: "/" });
    }
  };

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
            className="h-11 w-full rounded-md border border-border bg-card px-4 text-sm outline-none placeholder:text-faint focus:border-accent/50"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="h-11 w-full rounded-md border border-border bg-card px-4 text-sm outline-none placeholder:text-faint focus:border-accent/50"
          />
          <Button variant="hero" size="lg" className="w-full" type="submit" disabled={busy}>
            {isSignup ? "Create account" : "Sign in"}
          </Button>
        </form>

        <button
          onClick={() => setIsSignup((v) => !v)}
          className="mt-6 cursor-pointer text-xs text-muted-foreground hover:text-foreground"
        >
          {isSignup ? "Already have an account? Sign in" : "New here? Create an account"}
        </button>
      </div>
    </div>
  );
}
