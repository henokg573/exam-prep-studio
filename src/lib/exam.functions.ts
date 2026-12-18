import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { BookmarkItem, DashboardData, ModulePerformance, QuestionCategory } from "./exam-types";
import { toAttemptSummary } from "./exam-mappers";

const modeSchema = z.enum(["learning", "practice", "mock", "practical", "incorrect", "bookmarked"]);
const difficultySchema = z.enum(["Beginner", "Intermediate", "Advanced"]);

const startInputSchema = z.object({
  mode: modeSchema,
  moduleId: z.number().int().min(1).max(11).optional(),
  difficulty: difficultySchema.optional(),
  questionCount: z.number().int().min(1).max(50).optional(),
  timeLimitSeconds: z.number().int().min(60).max(10800).optional(),
});

export const startExam = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => startInputSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { startExamForUser } = await import("./exam.server");
    return startExamForUser(context.userId, {
      mode: data.mode,
      ...(data.moduleId === undefined ? {} : { moduleId: data.moduleId }),
      ...(data.difficulty === undefined ? {} : { difficulty: data.difficulty }),
      ...(data.questionCount === undefined ? {} : { questionCount: data.questionCount }),
      ...(data.timeLimitSeconds === undefined ? {} : { timeLimitSeconds: data.timeLimitSeconds }),
    });
  });

export const getExam = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ attemptId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { getExamForUser } = await import("./exam.server");
    return getExamForUser(context.userId, data.attemptId);
  });

export const saveExamAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    attemptId: z.string().uuid(),
    questionId: z.string().min(1),
    answers: z.array(z.number().int().nonnegative()).max(8),
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { saveAnswerForUser } = await import("./exam.server");
    return saveAnswerForUser(context.userId, data);
  });

export const toggleExamFlag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ attemptId: z.string().uuid(), questionId: z.string().min(1) }).parse(data))
  .handler(async ({ data, context }) => {
    const { toggleFlagForUser } = await import("./exam.server");
    return toggleFlagForUser(context.userId, data.attemptId, data.questionId);
  });

export const submitExam = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ attemptId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { submitExamForUser } = await import("./exam.server");
    return submitExamForUser(context.userId, data.attemptId);
  });

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<DashboardData> => {
    const [statsResult, performanceResult, attemptsResult, bookmarksResult] = await Promise.all([
      context.supabase.rpc("get_my_dashboard_stats").single(),
      context.supabase.rpc("get_my_module_performance"),
      context.supabase.from("exam_attempts").select("*").order("started_at", { ascending: false }).limit(8),
      context.supabase.from("bookmarks").select("question_id", { count: "exact", head: true }),
    ]);

    if (statsResult.error || performanceResult.error || attemptsResult.error || bookmarksResult.error) {
      throw new Error("Unable to load your learning progress.");
    }

    const stats = statsResult.data;
    const modulePerformance: ModulePerformance[] = performanceResult.data.map((row) => ({
      moduleId: row.module_id,
      answered: Number(row.answered),
      correct: Number(row.correct),
      percentage: Number(row.answered) > 0 ? Math.round((Number(row.correct) / Number(row.answered)) * 100) : 0,
    }));
    const ranked = [...modulePerformance].sort((a, b) => b.percentage - a.percentage);

    return {
      totalAttempts: Number(stats?.total_attempts ?? 0),
      completedQuestions: Number(stats?.completed_questions ?? 0),
      incorrectQuestions: Number(stats?.incorrect_questions ?? 0),
      averageScore: Math.round(Number(stats?.average_score ?? 0)),
      passRate: Math.round(Number(stats?.pass_rate ?? 0)),
      bookmarkCount: bookmarksResult.count ?? 0,
      strongestModule: ranked[0]?.moduleId ?? null,
      weakestModule: ranked.at(-1)?.moduleId ?? null,
      modulePerformance,
      recentAttempts: attemptsResult.data.map(toAttemptSummary),
    };
  });

export const getBookmarks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<BookmarkItem[]> => {
    const { data: bookmarks, error } = await context.supabase
      .from("bookmarks")
      .select("question_id, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Unable to load your bookmarks.");
    if (bookmarks.length === 0) return [];

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: questions, error: questionError } = await supabaseAdmin
      .from("questions")
      .select("id, module_id, prompt, category, difficulty")
      .in("id", bookmarks.map((bookmark) => bookmark.question_id));
    if (questionError) throw new Error("Unable to load your bookmarked questions.");
    const questionMap = new Map(questions.map((question) => [question.id, question]));

    return bookmarks.flatMap((bookmark) => {
      const question = questionMap.get(bookmark.question_id);
      if (!question) return [];
      return [{
        questionId: question.id,
        moduleId: question.module_id,
        prompt: question.prompt,
        category: question.category as QuestionCategory,
        difficulty: question.difficulty as BookmarkItem["difficulty"],
        createdAt: bookmark.created_at,
      }];
    });
  });

export const toggleBookmark = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ questionId: z.string().min(1) }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: existing, error: readError } = await context.supabase
      .from("bookmarks")
      .select("question_id")
      .eq("question_id", data.questionId)
      .maybeSingle();
    if (readError) throw new Error("Unable to update this bookmark.");

    if (existing) {
      const { error } = await context.supabase.from("bookmarks").delete().eq("question_id", data.questionId);
      if (error) throw new Error("Unable to remove this bookmark.");
      return { bookmarked: false };
    }

    const { error } = await context.supabase.from("bookmarks").insert({ user_id: context.userId, question_id: data.questionId });
    if (error) throw new Error("Unable to bookmark this question.");
    return { bookmarked: true };
  });
