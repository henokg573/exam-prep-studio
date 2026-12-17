import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

async function navigateAfterAuth(navigate: ReturnType<typeof useNavigate>) {
  const { data } = await supabase.auth.getUser();
  const userId = data.user?.id;
  if (!userId) {
    await navigate({ to: "/dashboard", replace: true });
    return;
  }
  const { data: adminRow } = await supabase
    .from("admin_users")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();
  if (adminRow) {
    await navigate({ to: "/admin", replace: true });
  } else {
    await navigate({ to: "/dashboard", replace: true });
  }
}

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in or register | CyberExam Academy" },
      {
        name: "description",
        content: "Access your private CyberExam Academy study dashboard and saved exam progress.",
      },
      { property: "og:title", content: "Join CyberExam Academy" },
      { property: "og:description", content: "Your private cybersecurity practice dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (user) void navigateAfterAuth(navigate);
  }, [user, navigate]);

  async function emailSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (mode === "signup") {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth` },
      });
      if (signUpError) setError(signUpError.message);
      else if (!data.session)
        setMessage("Check your email to confirm your account, then return here to sign in.");
      else await navigateAfterAuth(navigate);
    } else {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) setError(signInError.message);
      else await navigateAfterAuth(navigate);
    }
  }

  return (
    <div className="grid min-h-screen bg-card lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-navy p-12 text-navy-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-hero-grid opacity-60" />
        <div className="absolute -bottom-24 -right-24 size-96 rounded-full bg-primary/15 blur-3xl" />
        <Link to="/" className="relative w-fit">
          <Brand inverse />
        </Link>
        <div className="relative max-w-lg">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <BookOpenCheck />
          </div>
          <h1 className="mt-7 text-4xl font-extrabold leading-tight tracking-tight">
            Practice with purpose.
            <br />
            Progress with evidence.
          </h1>
          <p className="mt-5 leading-7 text-navy-muted">
            Your private study space for realistic cybersecurity questions, timed assessments and
            actionable module insights.
          </p>
          <div className="mt-8 space-y-4 text-sm text-navy-muted">
            {[
              "220 curriculum-aligned training questions",
              "Secure, private attempts and bookmarks",
              "Explanations that build professional judgment",
            ].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <CheckCircle2 className="size-5 text-primary" />
                {item}
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-navy-muted">
          Cybersecurity Officer & Practitioner · 32-hour training companion
        </p>
      </aside>
      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center justify-between">
            <Link to="/" className="lg:hidden">
              <Brand />
            </Link>
            <Link
              to="/"
              className="ml-auto flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-4" />
              Back to home
            </Link>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              {mode === "signin" ? "Welcome back" : "Join the academy"}
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              {mode === "signin" ? "Continue your preparation" : "Create your study account"}
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {mode === "signin"
                ? "Sign in to resume practice and review your progress."
                : "Register free. Your attempts, bookmarks and progress stay private."}
            </p>
          </div>
          <div
            className="mt-8 grid grid-cols-2 rounded-xl bg-muted p-1"
            role="tablist"
            aria-label="Account action"
          >
            <button
              role="tab"
              aria-selected={mode === "signin"}
              onClick={() => {
                setMode("signin");
                setError(null);
                setMessage(null);
              }}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${mode === "signin" ? "bg-card shadow-sm" : "text-muted-foreground"}`}
            >
              Sign in
            </button>
            <button
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => {
                setMode("signup");
                setError(null);
                setMessage(null);
              }}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${mode === "signup" ? "bg-card shadow-sm" : "text-muted-foreground"}`}
            >
              Create account
            </button>
          </div>
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Use email
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>
          <form onSubmit={(event) => void emailSubmit(event)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="h-11 pl-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  className="h-11 pl-10"
                />
              </div>
            </div>
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-destructive/10 px-3 py-2.5 text-xs leading-5 text-destructive"
              >
                {error}
              </p>
            )}
            {message && (
              <p
                role="status"
                className="rounded-lg bg-success px-3 py-2.5 text-xs leading-5 text-success-foreground"
              >
                {message}
              </p>
            )}
            <Button type="submit" className="h-11 w-full">
              <ShieldCheck />
              {mode === "signin" ? "Sign in to my dashboard" : "Create my account"}
              <ArrowRight />
            </Button>
          </form>
          <p className="mt-6 text-center text-[11px] leading-5 text-muted-foreground">
            By continuing, you agree to use technical exercises only in authorized or isolated
            training environments.
          </p>
        </div>
      </main>
    </div>
  );
}
