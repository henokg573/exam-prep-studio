import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, BookOpenCheck, CheckCircle2, LoaderCircle, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in or register | CyberExam Academy" },
      { name: "description", content: "Access your private CyberExam Academy study dashboard and saved exam progress." },
      { property: "og:title", content: "Join CyberExam Academy" },
      { property: "og:description", content: "Your private cybersecurity practice dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function GoogleLogo() {
  return <svg aria-hidden="true" className="size-[18px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;
}

function AuthPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => { if (user) void navigate({ to: "/dashboard", replace: true }); }, [user, navigate]);

  async function socialSignIn(provider: "google" | "lovable") {
    setError(null); setMessage(null); setPending(provider);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
    if (result.error) { setError(result.error.message); setPending(null); return; }
    if (!result.redirected) { await navigate({ to: "/dashboard" }); setPending(null); }
  }

  async function emailSubmit(event: FormEvent) {
    event.preventDefault(); setError(null); setMessage(null); setPending("email");
    if (mode === "signup") {
      const { data, error: signUpError } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/auth` } });
      if (signUpError) setError(signUpError.message);
      else if (!data.session) setMessage("Check your email to confirm your account, then return here to sign in.");
      else await navigate({ to: "/dashboard" });
    } else {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) setError(signInError.message); else await navigate({ to: "/dashboard" });
    }
    setPending(null);
  }

  return (
    <div className="grid min-h-screen bg-card lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-navy p-12 text-navy-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-hero-grid opacity-60" /><div className="absolute -bottom-24 -right-24 size-96 rounded-full bg-primary/15 blur-3xl" />
        <Link to="/" className="relative w-fit"><Brand inverse /></Link>
        <div className="relative max-w-lg"><div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><BookOpenCheck /></div><h1 className="mt-7 text-4xl font-extrabold leading-tight tracking-tight">Practice with purpose.<br />Progress with evidence.</h1><p className="mt-5 leading-7 text-navy-muted">Your private study space for realistic cybersecurity questions, timed assessments and actionable module insights.</p><div className="mt-8 space-y-4 text-sm text-navy-muted">{["220 curriculum-aligned training questions", "Secure, private attempts and bookmarks", "Explanations that build professional judgment"].map((item) => <div key={item} className="flex items-center gap-3"><CheckCircle2 className="size-5 text-primary" />{item}</div>)}</div></div>
        <p className="relative text-xs text-navy-muted">Cybersecurity Officer & Practitioner · 32-hour training companion</p>
      </aside>
      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center justify-between"><Link to="/" className="lg:hidden"><Brand /></Link><Link to="/" className="ml-auto flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Back to home</Link></div>
          <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{mode === "signin" ? "Welcome back" : "Join the academy"}</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight">{mode === "signin" ? "Continue your preparation" : "Create your study account"}</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">{mode === "signin" ? "Sign in to resume practice and review your progress." : "Register free. Your attempts, bookmarks and progress stay private."}</p></div>
          <div className="mt-8 grid grid-cols-2 rounded-xl bg-muted p-1" role="tablist" aria-label="Account action">
            <button role="tab" aria-selected={mode === "signin"} onClick={() => { setMode("signin"); setError(null); setMessage(null); }} className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${mode === "signin" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>Sign in</button>
            <button role="tab" aria-selected={mode === "signup"} onClick={() => { setMode("signup"); setError(null); setMessage(null); }} className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${mode === "signup" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>Create account</button>
          </div>
          <div className="mt-6 space-y-3">
            <Button type="button" variant="outline" disabled={pending !== null} onClick={() => void socialSignIn("google")} className="h-11 w-full border-google-border bg-google font-medium text-google-foreground hover:bg-google/90">{pending === "google" ? <LoaderCircle className="animate-spin" /> : <GoogleLogo />}<span className="pl-0.5">Continue with Google</span></Button>
            <Button type="button" variant="outline" disabled={pending !== null} onClick={() => void socialSignIn("lovable")} className="h-11 w-full">{pending === "lovable" ? <LoaderCircle className="animate-spin" /> : <LovableMark className="size-[18px]" />}<span>Continue with Lovable</span></Button>
          </div>
          <div className="my-6 flex items-center gap-3"><div className="h-px flex-1 bg-border" /><span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">or use email</span><div className="h-px flex-1 bg-border" /></div>
          <form onSubmit={(event) => void emailSubmit(event)} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="email">Email address</Label><div className="relative"><Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="h-11 pl-10" /></div></div>
            <div className="space-y-2"><Label htmlFor="password">Password</Label><div className="relative"><LockKeyhole className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="h-11 pl-10" /></div></div>
            {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-xs leading-5 text-destructive">{error}</p>}
            {message && <p role="status" className="rounded-lg bg-success px-3 py-2.5 text-xs leading-5 text-success-foreground">{message}</p>}
            <Button type="submit" disabled={pending !== null} className="h-11 w-full">{pending === "email" ? <LoaderCircle className="animate-spin" /> : <ShieldCheck />}{mode === "signin" ? "Sign in to my dashboard" : "Create my account"}<ArrowRight /></Button>
          </form>
          <p className="mt-6 text-center text-[11px] leading-5 text-muted-foreground">By continuing, you agree to use technical exercises only in authorized or isolated training environments.</p>
        </div>
      </main>
    </div>
  );
}
