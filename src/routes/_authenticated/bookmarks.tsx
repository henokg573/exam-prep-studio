import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Bookmark } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StartExamButton } from "@/components/start-exam-button";
import { bookmarksQueryOptions } from "@/lib/queries";
import { getModule } from "@/data/modules";

export const Route = createFileRoute("/_authenticated/bookmarks")({
  ssr: false,
  loader: ({ context }) => context.queryClient.ensureQueryData(bookmarksQueryOptions()),
  head: () => ({ meta: [{ title: "Bookmarks | CyberExam Academy" }] }),
  component: BookmarksPage,
});

function BookmarksPage() {
  const { data } = useSuspenseQuery(bookmarksQueryOptions());

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Saved questions"
        title="Your bookmarks"
        description="Questions you flagged for a second look. Revisit them or start a dedicated bookmarked review session."
        actions={
          <StartExamButton mode="bookmarked" disabled={data.length === 0}>
            Review all {data.length}
          </StartExamButton>
        }
      />

      {data.length === 0 ? (
        <div className="rounded-2xl border bg-card shadow-card">
          <EmptyState
            icon={Bookmark}
            title="No bookmarks yet"
            description="While taking an exam, tap the bookmark icon on any question to save it here for later review."
            action={
              <StartExamButton mode="learning" variant="outline">
                Start learning mode
              </StartExamButton>
            }
          />
        </div>
      ) : (
        <section className="rounded-2xl border bg-card shadow-card">
          <div className="divide-y">
            {data.map((bookmark) => {
              const module = getModule(bookmark.moduleId);
              return (
                <div key={bookmark.questionId} className="px-5 py-4 sm:px-6">
                  <div className="flex items-start justify-between gap-4">
                    <p className="min-w-0 text-sm font-medium">{bookmark.prompt}</p>
                    <Bookmark className="size-4 shrink-0 fill-current text-primary" />
                  </div>
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    Module {module?.id ?? bookmark.moduleId} ·{" "}
                    {module?.shortTitle ?? "Unknown module"}
                    {" · "}
                    {bookmark.difficulty}
                    {" · "}Saved {new Date(bookmark.createdAt).toLocaleDateString()}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
