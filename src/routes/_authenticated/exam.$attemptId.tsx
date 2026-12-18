import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, Check, CheckCircle2, ChevronLeft, Clock3, Flag, Lightbulb, LoaderCircle, RotateCcw, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { examQueryOptions } from "@/lib/queries";
import { saveExamAnswer, submitExam, toggleBookmark, toggleExamFlag } from "@/lib/exam.functions";
import type { ExamQuestion } from "@/lib/exam-types";
import { getModule } from "@/data/modules";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/exam/$attemptId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(examQueryOptions(params.attemptId)),
  head: () => ({ meta: [
    { title: "Exam room | CyberExam Academy" }, { name: "description", content: "Answer, flag and submit your saved cybersecurity practice exam." },
    { property: "og:title", content: "CyberExam exam room" }, { property: "og:description", content: "A focused private cybersecurity assessment." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: ExamRoom,
});

function formatTime(seconds: number) {
  const mins = Math.floor(seconds / 60); const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function ExamRoom() {
  const { attemptId } = Route.useParams();
  const { data } = useSuspenseQuery(examQueryOptions(attemptId));
  const [questions, setQuestions] = useState<ExamQuestion[]>(data.questions);
  const [currentIndex, setCurrentIndex] = useState(0);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const saveAnswer = useServerFn(saveExamAnswer);
  const flagQuestion = useServerFn(toggleExamFlag);
  const bookmarkQuestion = useServerFn(toggleBookmark);
  const submit = useServerFn(submitExam);
  const attempt = data.attempt;
  const current = questions[currentIndex] ?? questions[0];
  const answeredCount = questions.filter((question) => question.selectedAnswers.length > 0).length;
  const flaggedCount = questions.filter((question) => question.flagged).length;
  const deadline = useMemo(() => attempt.timeLimitSeconds ? new Date(attempt.startedAt).getTime() + attempt.timeLimitSeconds * 1000 : null, [attempt.startedAt, attempt.timeLimitSeconds]);
  const [remaining, setRemaining] = useState(() => deadline ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : 0);

  useEffect(() => { setQuestions(data.questions); }, [data.questions]);
  useEffect(() => {
    if (!deadline || attempt.status === "submitted") return;
    const update = () => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    update(); const timer = window.setInterval(update, 1000); return () => window.clearInterval(timer);
  }, [deadline, attempt.status]);

  const submitMutation = useMutation({
    mutationFn: submit,
    onSuccess: async () => {
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["dashboard"] }), queryClient.invalidateQueries({ queryKey: ["exam", attemptId] })]);
      await navigate({ to: "/results/$attemptId", params: { attemptId } });
    },
    onError: (error) => toast.error(error.message),
  });

  useEffect(() => {
    if (deadline && remaining === 0 && attempt.status === "in_progress" && !submitMutation.isPending) submitMutation.mutate({ data: { attemptId } });
  }, [remaining, deadline, attempt.status, attemptId, submitMutation]);

  const saveMutation = useMutation({
    mutationFn: (variables: { data: { attemptId: string; questionId: string; answers: number[] } }) => saveAnswer(variables),
    onSuccess: (result, variables) => {
      const { questionId, answers } = variables.data;
      setQuestions((items) => items.map((question) => question.id === questionId ? {
        ...question, selectedAnswers: answers,
        ...(result.feedback ? { isCorrect: result.feedback.isCorrect, correctAnswers: result.feedback.correctAnswers, explanation: result.feedback.explanation, optionExplanations: result.feedback.optionExplanations, learningObjective: result.feedback.learningObjective, reference: result.feedback.reference } : {}),
      } : question));
    },
    onError: (error) => toast.error(error.message),
  });
  const flagMutation = useMutation({ mutationFn: (variables: { data: { attemptId: string; questionId: string } }) => flagQuestion(variables), onSuccess: (result, variables) => setQuestions((items) => items.map((question) => question.id === variables.data.questionId ? { ...question, flagged: result.flagged } : question)), onError: (error) => toast.error(error.message) });
  const bookmarkMutation = useMutation({ mutationFn: (variables: { data: { questionId: string } }) => bookmarkQuestion(variables), onSuccess: (result, variables) => { setQuestions((items) => items.map((question) => question.id === variables.data.questionId ? { ...question, bookmarked: result.bookmarked } : question)); void queryClient.invalidateQueries({ queryKey: ["bookmarks"] }); }, onError: (error) => toast.error(error.message) });

  if (!current) return <div className="rounded-2xl border bg-card p-8">This exam has no available questions.</div>;
  const module = getModule(current.moduleId);
  const revealed = current.isCorrect !== undefined && current.isCorrect !== null;

  function chooseSingle(answer: number) {
    if (!current || (attempt.mode === "learning" && revealed) || saveMutation.isPending) return;
    saveMutation.mutate({ data: { attemptId, questionId: current.id, answers: [answer] } });
  }
  function toggleMultiple(answer: number) {
    if (!current || (attempt.mode === "learning" && revealed)) return;
    const answers = current.selectedAnswers.includes(answer) ? current.selectedAnswers.filter((item) => item !== answer) : [...current.selectedAnswers, answer].sort((a, b) => a - b);
    if (attempt.mode === "learning") setQuestions((items) => items.map((question) => question.id === current.id ? { ...question, selectedAnswers: answers } : question));
    else saveMutation.mutate({ data: { attemptId, questionId: current.id, answers } });
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-5 flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">{attempt.mode} mode</p><p className="mt-1 text-sm font-semibold">{module?.shortTitle ?? "Integrated assessment"}</p></div>
        <div className="flex items-center gap-4 text-xs"><span className="text-muted-foreground">{answeredCount}/{questions.length} answered</span>{deadline && <span className={cn("flex items-center gap-2 rounded-lg px-3 py-2 font-mono text-sm font-bold", remaining < 300 ? "bg-destructive/10 text-destructive" : "bg-secondary text-secondary-foreground")}><Clock3 className="size-4" />{formatTime(remaining)}</span>}</div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px]">
        <main className="min-w-0 rounded-2xl border bg-card shadow-card">
          <div className="border-b px-5 py-4 sm:px-7"><div className="flex items-center justify-between gap-4 text-xs text-muted-foreground"><span>Question {currentIndex + 1} of {questions.length}</span><div className="flex items-center gap-2"><span className="rounded-full bg-muted px-2.5 py-1 font-semibold">{current.difficulty}</span><span className="hidden rounded-full bg-secondary px-2.5 py-1 font-semibold text-secondary-foreground sm:inline">{current.category.replace("_", " ")}</span></div></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }} /></div></div>
          <div className="p-5 sm:p-7">
            <div className="flex items-start justify-between gap-4"><h1 className="text-balance font-display text-xl font-bold leading-8">{current.prompt}</h1><Button variant="ghost" size="icon" aria-label={current.flagged ? "Remove review flag" : "Flag for review"} onClick={() => flagMutation.mutate({ data: { attemptId, questionId: current.id } })} className={current.flagged ? "shrink-0 text-warning-foreground" : "shrink-0 text-muted-foreground"}><Flag className={current.flagged ? "fill-current" : ""} /></Button></div>
            {current.selection === "multiple" && <p className="mt-3 text-xs font-semibold text-primary">Select all answers that apply.</p>}
            {current.context && <pre className="mt-5 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl border bg-muted p-4 font-mono text-xs leading-6 text-foreground">{current.context}</pre>}
            <div className="mt-6 space-y-3" role="group" aria-label="Answer options">
              {current.options.map((option, index) => {
                const selected = current.selectedAnswers.includes(index);
                const correct = revealed && current.correctAnswers?.includes(index);
                const incorrect = revealed && selected && !correct;
                return <button key={index} aria-pressed={selected} disabled={saveMutation.isPending || (attempt.mode === "learning" && revealed)} onClick={() => current.selection === "single" ? chooseSingle(index) : toggleMultiple(index)} className={cn("grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-xl border p-4 text-left text-sm leading-6 transition-colors", correct ? "border-primary bg-success text-success-foreground" : incorrect ? "border-destructive bg-destructive/10 text-destructive" : selected ? "border-primary bg-accent text-accent-foreground" : "bg-card hover:border-primary/50 hover:bg-muted/50", (attempt.mode === "learning" && revealed) && "cursor-default")}><span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold", selected || correct ? "border-primary bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{selected && current.selection === "multiple" ? <Check className="size-4" /> : String.fromCharCode(65 + index)}</span><span className="min-w-0">{option}</span>{correct && <CheckCircle2 className="mt-1 size-4" />}{incorrect && <XCircle className="mt-1 size-4" />}</button>;
              })}
            </div>
            {attempt.mode === "learning" && current.selection === "multiple" && !revealed && <Button className="mt-5" disabled={current.selectedAnswers.length === 0 || saveMutation.isPending} onClick={() => saveMutation.mutate({ data: { attemptId, questionId: current.id, answers: current.selectedAnswers } })}>{saveMutation.isPending ? <LoaderCircle className="animate-spin" /> : <Check />}Check answer</Button>}
            {saveMutation.isPending && <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground"><LoaderCircle className="size-3.5 animate-spin" />Saving your answer…</p>}
            {revealed && <div className={cn("mt-6 rounded-xl p-5", current.isCorrect ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground")}><div className="flex items-center gap-2 font-display font-bold">{current.isCorrect ? <CheckCircle2 className="size-5" /> : <Lightbulb className="size-5" />}{current.isCorrect ? "Correct — well reasoned" : "Review the reasoning"}</div><p className="mt-3 text-sm leading-6">{current.explanation}</p>{!current.isCorrect && <p className="mt-3 text-xs font-semibold">Correct answer: {current.correctAnswers?.map((index) => `${String.fromCharCode(65 + index)}. ${current.options[index] ?? ""}`).join("; ")}</p>}{current.reference && <p className="mt-3 text-xs font-semibold">Reference: {current.reference}</p>}<Button variant="outline" size="sm" className="mt-4" onClick={() => saveMutation.mutate({ data: { attemptId, questionId: current.id, answers: [] } })}><RotateCcw />Try this question again</Button></div>}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-4 sm:px-7"><Button variant="ghost" size="sm" onClick={() => bookmarkMutation.mutate({ data: { questionId: current.id } })}>{current.bookmarked ? <BookmarkCheck className="text-primary" /> : <Bookmark />}{current.bookmarked ? "Bookmarked" : "Bookmark"}</Button><div className="flex gap-2"><Button variant="outline" size="sm" disabled={currentIndex === 0} onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}><ChevronLeft />Previous</Button><Button variant="outline" size="sm" disabled={currentIndex === questions.length - 1} onClick={() => setCurrentIndex((index) => Math.min(questions.length - 1, index + 1))}>Next<ArrowRight /></Button></div></div>
        </main>
        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-2xl border bg-card p-5 shadow-card"><div className="flex items-center justify-between"><h2 className="text-sm font-bold">Question navigator</h2><span className="text-[10px] text-muted-foreground">{flaggedCount} flagged</span></div><div className="mt-4 grid grid-cols-5 gap-2 lg:grid-cols-4">{questions.map((question, index) => <button key={question.id} aria-label={`Go to question ${index + 1}${question.flagged ? ", flagged" : ""}`} onClick={() => setCurrentIndex(index)} className={cn("relative flex aspect-square items-center justify-center rounded-lg border text-xs font-semibold", index === currentIndex ? "border-primary bg-primary text-primary-foreground" : question.selectedAnswers.length > 0 ? "border-primary/30 bg-accent text-accent-foreground" : "bg-muted text-muted-foreground")}>{index + 1}{question.flagged && <span className="absolute right-1 top-1 size-1.5 rounded-full bg-warning-foreground" />}</button>)}</div><div className="mt-4 space-y-2 text-[10px] text-muted-foreground"><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-primary" />Answered</span><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-warning-foreground" />Flagged for review</span></div></div>
          <AlertDialog><AlertDialogTrigger asChild><Button className="w-full" disabled={submitMutation.isPending || attempt.status === "submitted"}>{submitMutation.isPending ? <LoaderCircle className="animate-spin" /> : <Send />}Submit exam</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Ready to submit your answers?</AlertDialogTitle><AlertDialogDescription>You answered {answeredCount} of {questions.length} questions. {questions.length - answeredCount > 0 ? `${questions.length - answeredCount} remain unanswered. ` : ""}{flaggedCount > 0 ? `${flaggedCount} are flagged for review. ` : ""}You cannot change answers after submission.</AlertDialogDescription></AlertDialogHeader>{questions.length - answeredCount > 0 && <div className="flex items-center gap-2 rounded-lg bg-warning p-3 text-xs text-warning-foreground"><AlertTriangle className="size-4" />Unanswered questions score zero.</div>}<AlertDialogFooter><AlertDialogCancel>Keep reviewing</AlertDialogCancel><AlertDialogAction onClick={() => submitMutation.mutate({ data: { attemptId } })}>Submit and view results</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
          <Button variant="ghost" className="w-full" onClick={() => void navigate({ to: "/dashboard" })}><ArrowLeft />Save & exit to dashboard</Button>
        </aside>
      </div>
    </div>
  );
}
