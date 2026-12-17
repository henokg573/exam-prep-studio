import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpenCheck,
  Bookmark,
  CheckCircle2,
  ClipboardList,
  Clock3,
  RotateCcw,
  Target,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StartExamButton } from "@/components/start-exam-button";
import { Button } from "@/components/ui/button";
import { dashboardQueryOptions } from "@/lib/queries";
import { getModule, MODULES, TOTAL_QUESTIONS } from "@/data/modules";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQueryOptions()),
  head: () => ({
    meta: [
      { title: "My dashboard | CyberExam Academy" },
      {
        name: "description",
        content:
          "Track your cybersecurity practice scores, module progress and recent exam attempts.",
      },
      { property: "og:title", content: "My CyberExam dashboard" },
      {
        property: "og:description",
        content: "Private cybersecurity learning progress and recommendations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { data } = useSuspenseQuery(dashboardQueryOptions());
  const { user, isAdmin } = useAuth();
  const firstName = user?.email?.split("@")[0] ?? "Practitioner";
  const inProgress = data.recentAttempts.find((attempt) => attempt.status === "in_progress");
  const strongest = data.strongestModule ? getModule(data.strongestModule) : undefined;
  const weakest = data.weakestModule ? getModule(data.weakestModule) : undefined;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="My learning space"
        title={`Welcome back, ${firstName}`}
        description="Your next session is ready. Practice deliberately, review the explanation and close one knowledge gap at a time."
        actions={
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Button asChild variant="outline" className="hidden sm:inline-flex">
                <Link to="/admin">Admin panel</Link>
              </Button>
            )}
            <StartExamButton mode="mock" size="lg">
              Start mock exam
              <ArrowRight />
            </StartExamButton>
          </div>
        }
      />
      {inProgress && (
        <div className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-accent p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-accent-foreground">
              Resume where you stopped
            </p>
            <p className="mt-1 text-sm text-accent-foreground/80">
              Your {inProgress.mode} session has {inProgress.questionCount} questions and saved
              answers.
            </p>
          </div>
          <Button asChild>
            <Link to="/exam/$attemptId" params={{ attemptId: inProgress.id }}>
              Resume exam
              <ArrowRight />
            </Link>
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Questions completed",
            value: data.completedQuestions,
            note: `of ${TOTAL_QUESTIONS} available`,
            icon: BookOpenCheck,
          },
          {
            label: "Average score",
            value: `${data.averageScore}%`,
            note: data.totalAttempts ? `${data.passRate}% pass rate` : "No submitted exams yet",
            icon: Target,
          },
          {
            label: "Exam attempts",
            value: data.totalAttempts,
            note: "Submitted assessments",
            icon: ClipboardList,
          },
          {
            label: "Saved bookmarks",
            value: data.bookmarkCount,
            note: "Questions to revisit",
            icon: Bookmark,
          },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border bg-card p-5 shadow-card">
            <div className="flex items-start justify-between">
              <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
              <div className="flex size-9 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                <stat.icon className="size-4" />
              </div>
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold tracking-tight">{stat.value}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">{stat.note}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Performance by module</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Correct answers across submitted exams
              </p>
            </div>
            <TrendingUp className="size-5 text-primary" />
          </div>
          {data.modulePerformance.length === 0 ? (
            <div className="py-10">
              <EmptyState
                icon={Target}
                title="Your first result will appear here"
                description="Complete a learning session or mock exam to reveal your strongest and weakest modules."
                action={
                  <StartExamButton mode="learning" variant="outline">
                    Begin learning mode
                  </StartExamButton>
                }
              />
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {MODULES.map((module) => {
                const performance = data.modulePerformance.find(
                  (item) => item.moduleId === module.id,
                );
                const percentage = performance?.percentage ?? 0;
                return (
                  <div
                    key={module.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"
                  >
                    <div className="min-w-0">
                      <div className="mb-1.5 flex justify-between gap-3 text-xs">
                        <span className="truncate font-medium">
                          {module.id}. {module.shortTitle}
                        </span>
                        <span className="text-muted-foreground">
                          {performance
                            ? `${performance.correct}/${performance.answered}`
                            : "Not attempted"}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                    <span className="w-10 text-right text-xs font-bold">{percentage}%</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        <aside className="space-y-6">
          <div className="rounded-2xl bg-navy p-6 text-navy-foreground shadow-card">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Recommended next
            </p>
            <h2 className="mt-3 text-xl font-bold">
              {weakest ? `Strengthen ${weakest.shortTitle}` : "Build your baseline"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-navy-muted">
              {weakest
                ? "Your results suggest this module will benefit most from focused review."
                : "Start with an untimed session across the curriculum and learn from every explanation."}
            </p>
            <StartExamButton mode="learning" moduleId={weakest?.id} className="mt-5 w-full">
              {weakest ? "Practice this module" : "Start learning mode"}
              <ArrowRight />
            </StartExamButton>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <StartExamButton
              mode="incorrect"
              variant="outline"
              showIcon={false}
              disabled={data.incorrectQuestions === 0}
              className="h-auto min-h-24 flex-col gap-2 whitespace-normal py-4"
            >
              <RotateCcw className="size-5 text-primary" />
              <span>Retry incorrect</span>
              <span className="text-[10px] font-normal text-muted-foreground">
                {data.incorrectQuestions} to review
              </span>
            </StartExamButton>
            <StartExamButton
              mode="bookmarked"
              variant="outline"
              showIcon={false}
              disabled={data.bookmarkCount === 0}
              className="h-auto min-h-24 flex-col gap-2 whitespace-normal py-4"
            >
              <Bookmark className="size-5 text-primary" />
              <span>Review saved</span>
              <span className="text-[10px] font-normal text-muted-foreground">
                {data.bookmarkCount} bookmarked
              </span>
            </StartExamButton>
          </div>
          {(strongest || weakest) && (
            <div className="rounded-2xl border bg-card p-5 text-xs shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Strongest module</span>
                <span className="font-semibold text-success-foreground">
                  {strongest?.shortTitle ?? "—"}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-muted-foreground">Focus area</span>
                <span className="text-right font-semibold text-warning-foreground">
                  {weakest?.shortTitle ?? "—"}
                </span>
              </div>
            </div>
          )}
        </aside>
      </div>

      <section className="rounded-2xl border bg-card shadow-card">
        <div className="flex items-center justify-between border-b px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold">Recent attempts</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Your latest practice and examination activity
            </p>
          </div>
          <Clock3 className="size-5 text-muted-foreground" />
        </div>
        {data.recentAttempts.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ClipboardList}
              title="No exam history yet"
              description="Your scores and answer reviews will be saved here after your first session."
            />
          </div>
        ) : (
          <div className="divide-y">
            {data.recentAttempts.map((attempt) => {
              const module = attempt.moduleId ? getModule(attempt.moduleId) : undefined;
              return (
                <Link
                  key={attempt.id}
                  to={attempt.status === "submitted" ? "/results/$attemptId" : "/exam/$attemptId"}
                  params={{ attemptId: attempt.id }}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 hover:bg-muted/50 sm:px-6"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                      {attempt.status === "submitted" ? (
                        <CheckCircle2 className="size-4" />
                      ) : (
                        <Clock3 className="size-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold capitalize">
                        {attempt.mode} · {module?.shortTitle ?? "All modules"}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {new Date(attempt.startedAt).toLocaleDateString()} · {attempt.questionCount}{" "}
                        questions
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display text-lg font-bold">
                      {attempt.status === "submitted" ? `${Math.round(attempt.score)}%` : "Resume"}
                    </span>
                    <ArrowRight className="size-4 text-muted-foreground" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
