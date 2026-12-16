import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Bookmark, Check, CheckCircle2, Flag, Lightbulb, RotateCcw, Target, X, XCircle } from "lucide-react";
import { z } from "zod";
import { examQueryOptions } from "@/lib/queries";
import { getModule } from "@/data/modules";
import { Button } from "@/components/ui/button";
import { StartExamButton } from "@/components/start-exam-button";
import { PageHeader } from "@/components/page-header";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/results/$attemptId")({
  validateSearch: z.object({ filter: z.string().default("all").catch("all") }),
  loaderDeps: ({ search }) => ({ filter: search.filter }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(examQueryOptions(params.attemptId)),
  head: () => ({ meta: [
    { title: "Exam results & review | CyberExam Academy" }, { name: "description", content: "Review your cybersecurity exam score, correct answers and detailed explanations." },
    { property: "og:title", content: "CyberExam results" }, { property: "og:description", content: "Private exam score and answer review." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: ResultsPage,
});

function ResultsPage() {
  const { attemptId } = Route.useParams();
  const { filter } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(examQueryOptions(attemptId));
  const { attempt, questions } = data;
  const incorrect = questions.filter((question) => question.selectedAnswers.length > 0 && question.isCorrect === false).length;
  const unanswered = questions.filter((question) => question.selectedAnswers.length === 0).length;
  const passed = attempt.score >= 70;
  const visible = questions.filter((question) => filter === "incorrect" ? question.isCorrect === false : filter === "correct" ? question.isCorrect === true : filter === "flagged" ? question.flagged : true);
  const moduleScores = [...new Set(questions.map((question) => question.moduleId))].map((moduleId) => {
    const items = questions.filter((question) => question.moduleId === moduleId);
    const correct = items.filter((question) => question.isCorrect).length;
    return { moduleId, total: items.length, correct, percentage: Math.round((correct / items.length) * 100) };
  });

  if (attempt.status !== "submitted") return <div className="rounded-2xl border bg-card p-8 text-center"><h1 className="text-xl font-bold">This exam is still in progress</h1><p className="mt-2 text-sm text-muted-foreground">Submit your answers before opening the results review.</p><Button asChild className="mt-5"><Link to="/exam/$attemptId" params={{ attemptId }}>Return to exam<ArrowRight /></Link></Button></div>;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Assessment complete" title={passed ? "Strong work — you passed this session" : "Your review plan is ready"} description="Use the explanations below to understand each decision, then turn weak areas into your next focused practice session." actions={<Button asChild variant="outline"><Link to="/dashboard"><ArrowLeft />Dashboard</Link></Button>} />
      <section className="grid overflow-hidden rounded-3xl border bg-card shadow-card lg:grid-cols-[0.8fr_1.2fr]">
        <div className="flex flex-col items-center justify-center bg-navy p-8 text-center text-navy-foreground"><div className={cn("flex size-36 flex-col items-center justify-center rounded-full border-8", passed ? "border-primary" : "border-warning-foreground")}><span className="font-display text-4xl font-extrabold">{Math.round(attempt.score)}%</span><span className="text-xs text-navy-muted">Your score</span></div><div className={cn("mt-5 rounded-full px-4 py-1.5 text-xs font-bold", passed ? "bg-primary text-primary-foreground" : "bg-warning text-warning-foreground")}>{passed ? "PASSED · 70% threshold" : "BELOW 70% · KEEP PRACTICING"}</div><p className="mt-4 text-xs text-navy-muted">{attempt.mode} · {attempt.questionCount} questions · {new Date(attempt.submittedAt ?? attempt.startedAt).toLocaleString()}</p></div>
        <div className="grid grid-cols-3 divide-x p-5 sm:p-8"><div className="flex flex-col items-center justify-center text-center"><CheckCircle2 className="size-5 text-primary" /><p className="mt-3 font-display text-2xl font-extrabold">{attempt.correctCount}</p><p className="mt-1 text-xs text-muted-foreground">Correct</p></div><div className="flex flex-col items-center justify-center text-center"><XCircle className="size-5 text-destructive" /><p className="mt-3 font-display text-2xl font-extrabold">{incorrect}</p><p className="mt-1 text-xs text-muted-foreground">Incorrect</p></div><div className="flex flex-col items-center justify-center text-center"><Target className="size-5 text-warning-foreground" /><p className="mt-3 font-display text-2xl font-extrabold">{unanswered}</p><p className="mt-1 text-xs text-muted-foreground">Unanswered</p></div></div>
      </section>
      <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
        <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-6"><h2 className="text-lg font-bold">Module breakdown</h2><div className="mt-5 grid gap-4 sm:grid-cols-2">{moduleScores.map((item) => { const module = getModule(item.moduleId); return <div key={item.moduleId}><div className="mb-2 flex justify-between gap-3 text-xs"><span className="font-medium">{item.moduleId}. {module?.shortTitle}</span><span className="font-bold">{item.percentage}%</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${item.percentage}%` }} /></div><p className="mt-1 text-[10px] text-muted-foreground">{item.correct} of {item.total} correct</p></div>; })}</div></section>
        <aside className="flex flex-col justify-center rounded-2xl bg-accent p-6 lg:w-72"><RotateCcw className="size-6 text-primary" /><h2 className="mt-3 font-bold">Turn mistakes into progress</h2><p className="mt-2 text-xs leading-5 text-muted-foreground">Create a fresh session from your incorrect answers across submitted exams.</p><StartExamButton mode="incorrect" disabled={incorrect === 0} className="mt-4">Retry incorrect answers</StartExamButton></aside>
      </div>
      <section>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Answer review</p><h2 className="mt-2 text-2xl font-bold">Understand every decision</h2></div><div className="flex flex-wrap gap-2">{["all", "incorrect", "correct", "flagged"].map((item) => <Button key={item} size="sm" variant={filter === item ? "default" : "outline"} onClick={() => void navigate({ to: ".", search: { filter: item } })} className="capitalize">{item === "flagged" && <Flag />}{item}</Button>)}</div></div>
        <div className="mt-6 space-y-5">{visible.map((question) => { const index = questions.findIndex((item) => item.id === question.id); const module = getModule(question.moduleId); return <article key={question.id} className="overflow-hidden rounded-2xl border bg-card shadow-card"><div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-3 text-xs sm:px-6"><div className="flex items-center gap-3"><span className="font-bold">Question {index + 1}</span><span className="text-muted-foreground">Module {question.moduleId} · {module?.shortTitle}</span></div><div className="flex items-center gap-2">{question.flagged && <Flag className="size-4 text-warning-foreground" />}{question.bookmarked && <Bookmark className="size-4 text-primary" />}<span className={cn("flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold", question.isCorrect ? "bg-success text-success-foreground" : "bg-destructive/10 text-destructive")}>{question.isCorrect ? <Check className="size-3.5" /> : <X className="size-3.5" />}{question.isCorrect ? "Correct" : question.selectedAnswers.length === 0 ? "Unanswered" : "Incorrect"}</span></div></div><div className="p-5 sm:p-6"><h3 className="text-balance text-lg font-bold leading-7">{question.prompt}</h3>{question.context && <pre className="mt-4 max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-muted p-4 font-mono text-xs leading-6">{question.context}</pre>}<div className="mt-5 space-y-3">{question.options.map((option, optionIndex) => { const selected = question.selectedAnswers.includes(optionIndex); const correct = question.correctAnswers?.includes(optionIndex); return <div key={optionIndex} className={cn("rounded-xl border p-4 text-sm", correct ? "border-primary bg-success text-success-foreground" : selected ? "border-destructive bg-destructive/10" : "bg-card")}><div className="flex items-start gap-3"><span className="font-bold">{String.fromCharCode(65 + optionIndex)}.</span><span className="flex-1 leading-6">{option}</span><span className="shrink-0 text-[10px] font-bold uppercase">{correct ? "Correct answer" : selected ? "Your answer" : ""}</span></div>{question.optionExplanations?.[optionIndex] && <p className="mt-2 border-t border-current/10 pt-2 text-xs leading-5 opacity-80">{question.optionExplanations[optionIndex]}</p>}</div>; })}</div><div className="mt-5 rounded-xl bg-secondary p-4 text-secondary-foreground"><div className="flex items-center gap-2 text-sm font-bold"><Lightbulb className="size-4" />Explanation</div><p className="mt-2 text-sm leading-6">{question.explanation}</p>{question.learningObjective && <p className="mt-3 text-xs leading-5"><strong>Learning objective:</strong> {question.learningObjective}</p>}{question.reference && <p className="mt-2 text-xs"><strong>Reference:</strong> {question.reference}</p>}</div></div></article>; })}</div>
        {visible.length === 0 && <div className="mt-6 rounded-2xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">No questions match this review filter.</div>}
      </section>
    </div>
  );
}
