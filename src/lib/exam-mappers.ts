import type { Database, Json } from "@/integrations/supabase/types";
import type { AttemptSummary, Difficulty, ExamMode } from "./exam-types";

export type AttemptRow = Database["public"]["Tables"]["exam_attempts"]["Row"];
export type QuestionRow = Database["public"]["Tables"]["questions"]["Row"];
export type AttemptQuestionRow = Database["public"]["Tables"]["attempt_questions"]["Row"];

const MODES: ExamMode[] = ["learning", "practice", "mock", "practical", "incorrect", "bookmarked"];
const DIFFICULTIES: Difficulty[] = ["Beginner", "Intermediate", "Advanced"];

export function numberArray(value: Json): number[] {
  return Array.isArray(value) ? value.filter((item): item is number => typeof item === "number") : [];
}

export function stringArray(value: Json): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export function sameAnswers(left: number[], right: number[]): boolean {
  const a = [...new Set(left)].sort((x, y) => x - y);
  const b = [...new Set(right)].sort((x, y) => x - y);
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

export function toAttemptSummary(row: AttemptRow): AttemptSummary {
  const mode = MODES.includes(row.mode as ExamMode) ? (row.mode as ExamMode) : "practice";
  const difficulty = row.difficulty && DIFFICULTIES.includes(row.difficulty as Difficulty)
    ? (row.difficulty as Difficulty)
    : null;

  return {
    id: row.id,
    moduleId: row.module_id,
    mode,
    difficulty,
    status: row.status === "submitted" ? "submitted" : "in_progress",
    questionCount: row.question_count,
    correctCount: row.correct_count,
    score: Number(row.score),
    timeLimitSeconds: row.time_limit_seconds,
    startedAt: row.started_at,
    submittedAt: row.submitted_at,
  };
}
