import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, BookOpenCheck, Check, CheckCircle2, ChevronDown, Clock3, FileCheck2, LineChart, ListChecks, ShieldCheck, Sparkles, Target, TerminalSquare } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { MODULES, TOTAL_QUESTIONS } from "@/data/modules";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CyberExam Academy | Cybersecurity Officer & Practitioner Practice" },
      { name: "description", content: "Practice 220 cybersecurity questions, take timed mock exams and master all 11 officer and practitioner modules." },
      { property: "og:title", content: "CyberExam Academy" },
      { property: "og:description", content: "Think like an officer. Respond like a practitioner." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const [showAll, setShowAll] = useState(false);
  const { user } = useAuth();
  const visibleModules = showAll ? MODULES : MODULES.slice(0, 6);

  return (
    <div className="min-h-screen bg-background">
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Brand inverse />
          <nav className="hidden items-center gap-8 text-sm font-medium text-navy-muted md:flex" aria-label="Main navigation">
            <a href="#curriculum" className="transition-colors hover:text-navy-foreground">Curriculum</a>
            <a href="#method" className="transition-colors hover:text-navy-foreground">How it works</a>
          </nav>
          <Button asChild variant="outline" className="border-navy-muted/40 bg-navy-soft/40 text-navy-foreground hover:bg-navy-soft hover:text-navy-foreground">
            <Link to={user ? "/dashboard" : "/auth"}>{user ? "Open dashboard" : "Sign in"}<ArrowRight /></Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-navy pb-20 pt-32 text-navy-foreground sm:pb-28 sm:pt-40">
          <div className="absolute inset-0 bg-hero-grid opacity-60" />
          <div className="absolute -right-32 top-10 size-96 rounded-full bg-primary/15 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="animate-fade-up">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-navy-muted/25 bg-navy-soft/60 px-3.5 py-2 text-xs font-semibold text-navy-muted">
                <Sparkles className="size-3.5 text-primary" /> 32-hour professional training companion
              </div>
              <h1 className="text-balance max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-[-0.035em] sm:text-6xl">
                Think like an officer.<br /><span className="text-primary">Respond like a practitioner.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-navy-muted sm:text-lg">
                Build professional judgment with realistic scenarios, technical exercises and timed exams—across governance, risk, security operations and resilience.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" className="h-12 rounded-xl px-6 font-semibold">
                  <Link to={user ? "/dashboard" : "/auth"}>{user ? "Continue practicing" : "Start practicing free"}<ArrowRight /></Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-12 rounded-xl border-navy-muted/30 bg-transparent px-6 text-navy-foreground hover:bg-navy-soft hover:text-navy-foreground">
                  <a href="#curriculum">Explore the curriculum<ChevronDown /></a>
                </Button>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs text-navy-muted">
                <span className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" />Instant explanations</span>
                <span className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" />Private progress tracking</span>
                <span className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" />No official exam affiliation</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-lg lg:mx-0 lg:justify-self-end">
              <div className="absolute -inset-5 rounded-[2rem] bg-primary/10 blur-2xl" />
              <div className="relative overflow-hidden rounded-3xl border border-navy-muted/20 bg-card text-card-foreground shadow-elegant">
                <div className="flex items-center justify-between border-b px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><BookOpenCheck className="size-4 text-primary" />LEARNING MODE PREVIEW</div>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold text-secondary-foreground">MODULE 6</span>
                </div>
                <div className="p-5 sm:p-7">
                  <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground"><span>Question 08 of 25</span><span className="flex items-center gap-1.5"><Clock3 className="size-3.5" />No time limit</span></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full w-[32%] rounded-full bg-primary" /></div>
                  <p className="mt-6 font-display text-lg font-bold leading-7">A SIEM reports 35 failed logins followed by one success from an unfamiliar IP. What is the strongest next step?</p>
                  <div className="mt-5 space-y-3 text-sm">
                    <div className="rounded-xl border p-3.5 text-muted-foreground">A. Close the alert as normal authentication noise</div>
                    <div className="rounded-xl border border-primary bg-accent p-3.5 font-medium text-accent-foreground"><span className="flex items-center gap-2"><Check className="size-4" />B. Investigate the success and correlate source, MFA and account activity</span></div>
                    <div className="rounded-xl border p-3.5 text-muted-foreground">C. Delete the authentication logs</div>
                  </div>
                  <div className="mt-5 rounded-xl bg-success p-4 text-xs leading-5 text-success-foreground">
                    <strong>Why this matters:</strong> The sequence may indicate account compromise. Preserve evidence and establish context before containment or closure.
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-5 -left-3 flex items-center gap-3 rounded-2xl border bg-card px-4 py-3 text-card-foreground shadow-card sm:-left-8">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"><LineChart className="size-4" /></div>
                <div><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Track what matters</p><p className="text-sm font-bold">Module-level insight</p></div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b bg-card">
          <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x px-5 sm:px-8 md:grid-cols-4">
            {[["220", "Training questions"], ["11", "Learning modules"], ["4", "Core study modes"], ["100%", "Answer explanations"]].map(([value, label]) => (
              <div key={label} className="px-4 py-7 text-center sm:py-9"><p className="font-display text-2xl font-extrabold sm:text-3xl">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p></div>
            ))}
          </div>
        </section>

        <section id="curriculum" className="mx-auto max-w-7xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-28">
          <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Complete curriculum</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">One academy. Every security discipline.</h2><p className="mt-4 leading-7 text-muted-foreground">Follow the exact 11-module structure of the Cybersecurity Officer & Practitioner program, from governance to the integrated capstone.</p></div>
          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleModules.map((module) => (
              <article key={module.id} className="group rounded-2xl border bg-card p-5 shadow-card transition-transform hover:-translate-y-1">
                <div className="flex items-start justify-between gap-4"><div className="flex size-10 items-center justify-center rounded-xl bg-navy font-display text-sm font-bold text-navy-foreground">{String(module.id).padStart(2, "0")}</div><span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">{module.questionCount} questions</span></div>
                <h3 className="mt-5 min-h-12 font-display text-base font-bold leading-6">{module.shortTitle}</h3>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{module.description}</p>
                <div className="mt-5 flex items-center justify-between border-t pt-4 text-xs text-muted-foreground"><span>{module.hours} training hours</span><span className="font-semibold text-primary">{module.topics[0]}</span></div>
              </article>
            ))}
          </div>
          <div className="mt-8 text-center"><Button variant="outline" onClick={() => setShowAll((value) => !value)}>{showAll ? "Show fewer modules" : "View all 11 modules"}<ChevronDown className={showAll ? "rotate-180" : ""} /></Button></div>
        </section>

        <section id="method" className="scroll-mt-8 border-y bg-card">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
            <div className="text-center"><p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Built for deliberate practice</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight">Learn. Practice. Assess. Improve.</h2></div>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {[
                { icon: ListChecks, step: "01", title: "Practice by module", text: "Build foundations with untimed questions, instant feedback and clear learning references." },
                { icon: TerminalSquare, step: "02", title: "Apply your judgment", text: "Interpret logs, assess risk and work through realistic incident and governance scenarios." },
                { icon: Target, step: "03", title: "Close your gaps", text: "Take timed exams, retry incorrect answers and use module analytics to guide your next session." },
              ].map((item) => <div key={item.step} className="relative"><div className="flex items-center justify-between"><div className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground"><item.icon className="size-5" /></div><span className="font-display text-4xl font-extrabold text-muted">{item.step}</span></div><h3 className="mt-5 text-lg font-bold">{item.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{item.text}</p></div>)}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-navy px-6 py-12 text-center text-navy-foreground sm:px-12 sm:py-16">
            <div className="absolute inset-0 bg-hero-grid opacity-50" /><div className="relative mx-auto max-w-2xl"><ShieldCheck className="mx-auto size-10 text-primary" /><h2 className="mt-5 text-3xl font-extrabold tracking-tight">Your next strong answer starts here.</h2><p className="mt-4 text-navy-muted">Create your free account and build a private record of your progress across all {TOTAL_QUESTIONS} training questions.</p><Button asChild size="lg" className="mt-7 h-12 rounded-xl px-7"><Link to={user ? "/dashboard" : "/auth"}>{user ? "Open my dashboard" : "Create my free account"}<ArrowRight /></Link></Button></div>
          </div>
        </section>
      </main>
      <footer className="border-t"><div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-xs text-muted-foreground sm:px-8 md:flex-row md:items-center md:justify-between"><Brand /><p className="max-w-xl leading-5">Original training content for instructor review. Not affiliated with or endorsed by ISACA, ISO, NIST or any certification body.</p><div className="flex items-center gap-2"><FileCheck2 className="size-4 text-primary" />Authorized labs only</div></div></footer>
    </div>
  );
}
