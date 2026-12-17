import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Clock3, ClipboardList } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StartExamButton } from "@/components/start-exam-button";
import { dashboardQueryOptions } from "@/lib/queries";
import { getModule } from "@/data/modules";

export const Route = createFileRoute("/_authenticated/history")({
  ssr: false,
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQueryOptions()),
  head: () => ({ meta: [{ title: "Exam history | CyberExam Academy" }] }),
  component: HistoryPage,
});

function HistoryPage() {
  const { data } = useSuspenseQuery(dashboardQueryOptions());

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Progress log"
        title="Exam history"
        description="Every attempt you have started, including unfinished sessions you can resume."
        actions={<StartExamButton mode="mock">Start new mock exam</StartExamButton>}
      />

      {data.recentAttempts.length === 0 ? (
        <div className="rounded-2xl border bg-card shadow-card">
          <EmptyState
            icon={ClipboardList}
            title="No exam history yet"
            description="Your sessions will appear here with scores and resume links once you begin practicing."
            action={
              <StartExamButton mode="learning" variant="outline">
                Begin learning mode
              </StartExamButton>
            }
          />
        </div>
      ) : (
        <section className="rounded-2xl border bg-card shadow-card">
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
                        {new Date(attempt.startedAt).toLocaleString()} · {attempt.questionCount}{" "}
                        questions
                        {attempt.difficulty ? ` · ${attempt.difficulty}` : ""}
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
        </section>
      )}
    </div>
  );
}
