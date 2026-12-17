import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { BarChart3, Target, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StartExamButton } from "@/components/start-exam-button";
import { dashboardQueryOptions } from "@/lib/queries";
import { MODULES, TOTAL_QUESTIONS, getModule } from "@/data/modules";

export const Route = createFileRoute("/_authenticated/results")({
  ssr: false,
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQueryOptions()),
  head: () => ({ meta: [{ title: "Performance | CyberExam Academy" }] }),
  component: PerformancePage,
});

function PerformancePage() {
  const { data } = useSuspenseQuery(dashboardQueryOptions());
  const strongest = data.strongestModule ? getModule(data.strongestModule) : undefined;
  const weakest = data.weakestModule ? getModule(data.weakestModule) : undefined;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Analytics"
        title="Performance overview"
        description="Score trends and module mastery based on your submitted assessments."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Average score",
            value: `${data.averageScore}%`,
            note: data.totalAttempts ? `${data.passRate}% pass rate` : "No submitted exams yet",
            icon: Target,
          },
          {
            label: "Submitted exams",
            value: data.totalAttempts,
            note: "Total attempts logged",
            icon: BarChart3,
          },
          {
            label: "Questions completed",
            value: data.completedQuestions,
            note: `of ${TOTAL_QUESTIONS} available`,
            icon: TrendingUp,
          },
          {
            label: "To review",
            value: data.incorrectQuestions,
            note: "Incorrect answers to retry",
            icon: Target,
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

      <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Mastery by module</h2>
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
              title="No performance data yet"
              description="Complete a learning session or mock exam to reveal your module mastery."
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

      {(strongest || weakest) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {strongest && (
            <div className="rounded-2xl border bg-card p-5 shadow-card">
              <p className="text-xs font-bold uppercase tracking-wider text-success-foreground">
                Strongest module
              </p>
              <h3 className="mt-2 text-lg font-bold">
                {strongest.id}. {strongest.shortTitle}
              </h3>
              <StartExamButton
                mode="learning"
                moduleId={strongest.id}
                variant="outline"
                className="mt-4"
              >
                Keep sharpening
              </StartExamButton>
            </div>
          )}
          {weakest && (
            <div className="rounded-2xl border bg-card p-5 shadow-card">
              <p className="text-xs font-bold uppercase tracking-wider text-warning-foreground">
                Focus area
              </p>
              <h3 className="mt-2 text-lg font-bold">
                {weakest.id}. {weakest.shortTitle}
              </h3>
              <StartExamButton
                mode="learning"
                moduleId={weakest.id}
                variant="outline"
                className="mt-4"
              >
                Practice this module
              </StartExamButton>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
