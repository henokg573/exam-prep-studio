import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { AnswerFeedback, AttemptDetail, Difficulty, ExamMode, ExamQuestion, QuestionCategory, SelectionMode } from "./exam-types";
import { numberArray, sameAnswers, stringArray, toAttemptSummary, type AttemptQuestionRow, type AttemptRow, type QuestionRow } from "./exam-mappers";

export type StartExamInput = {
  mode: ExamMode;
  moduleId?: number;
  difficulty?: Difficulty;
  questionCount?: number;
  timeLimitSeconds?: number;
};

const CATEGORIES: QuestionCategory[] = ["multiple_choice", "scenario", "practical", "true_false", "sequencing"];
const DIFFICULTIES: Difficulty[] = ["Beginner", "Intermediate", "Advanced"];

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    const current = result[index];
    const random = result[randomIndex];
    if (current !== undefined && random !== undefined) {
      result[index] = random;
      result[randomIndex] = current;
    }
  }
  return result;
}

async function getOwnedAttempt(userId: string, attemptId: string): Promise<AttemptRow> {
  const { data, error } = await supabaseAdmin
    .from("exam_attempts")
    .select("*")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error("Unable to load this exam attempt.");
  if (!data) throw new Error("Exam attempt not found.");
  return data;
}

async function getQuestionsById(questionIds: string[]): Promise<QuestionRow[]> {
  if (questionIds.length === 0) return [];
  const { data, error } = await supabaseAdmin.from("questions").select("*").in("id", questionIds);
  if (error) throw new Error("Unable to load the exam questions.");
  return data;
}

function toExamQuestion(
  question: QuestionRow,
  attemptQuestion: AttemptQuestionRow,
  revealAnswer: boolean,
  bookmarked: boolean,
): ExamQuestion {
  const base: ExamQuestion = {
    id: question.id,
    moduleId: question.module_id,
    category: CATEGORIES.includes(question.category as QuestionCategory)
      ? (question.category as QuestionCategory)
      : "multiple_choice",
    difficulty: DIFFICULTIES.includes(question.difficulty as Difficulty)
      ? (question.difficulty as Difficulty)
      : "Intermediate",
    prompt: question.prompt,
    context: question.context,
    options: stringArray(question.options),
    selection: question.selection === "multiple" ? "multiple" : "single",
    estimatedSeconds: question.estimated_seconds,
    selectedAnswers: numberArray(attemptQuestion.selected_answers),
    flagged: attemptQuestion.flagged,
    bookmarked,
  };

  if (!revealAnswer) return base;

  return {
    ...base,
    isCorrect: attemptQuestion.is_correct,
    correctAnswers: numberArray(question.correct_answers),
    explanation: question.explanation,
    optionExplanations: stringArray(question.option_explanations),
    learningObjective: question.learning_objective,
    reference: question.reference,
  };
}

export async function startExamForUser(userId: string, input: StartExamInput): Promise<{ attemptId: string }> {
  let sourceIds: string[] | null = null;

  if (input.mode === "bookmarked") {
    const { data, error } = await supabaseAdmin.from("bookmarks").select("question_id").eq("user_id", userId);
    if (error) throw new Error("Unable to load your bookmarks.");
    sourceIds = data.map((row) => row.question_id);
  }

  if (input.mode === "incorrect") {
    const { data: attempts, error: attemptError } = await supabaseAdmin
      .from("exam_attempts")
      .select("id")
      .eq("user_id", userId)
      .order("started_at", { ascending: false })
      .limit(100);
    if (attemptError) throw new Error("Unable to load your incorrect answers.");
    const attemptIds = attempts.map((attempt) => attempt.id);
    if (attemptIds.length === 0) throw new Error("Complete an exam first, then retry your incorrect answers here.");
    const { data, error } = await supabaseAdmin
      .from("attempt_questions")
      .select("question_id")
      .in("attempt_id", attemptIds)
      .eq("is_correct", false);
    if (error) throw new Error("Unable to load your incorrect answers.");
    sourceIds = [...new Set(data.map((row) => row.question_id))];
  }

  if (sourceIds && sourceIds.length === 0) {
    throw new Error(input.mode === "bookmarked" ? "Bookmark a question first, then start a bookmarked review." : "You have no incorrect answers to retry yet.");
  }

  let query = supabaseAdmin.from("questions").select("id");
  if (input.moduleId) query = query.eq("module_id", input.moduleId);
  if (input.difficulty) query = query.eq("difficulty", input.difficulty);
  if (input.mode === "practical") query = query.in("category", ["practical", "scenario"]);
  if (sourceIds) query = query.in("id", sourceIds);

  const { data: available, error } = await query.limit(500);
  if (error) throw new Error("Unable to prepare your question set.");

  const defaultCount = input.mode === "mock" ? 40 : input.mode === "practical" ? 12 : input.mode === "practice" ? 15 : 10;
  const requestedCount = Math.min(Math.max(input.questionCount ?? defaultCount, 1), 50);
  const selectedIds = shuffle(available.map((row) => row.id)).slice(0, requestedCount);
  if (selectedIds.length === 0) throw new Error("No questions match these settings yet. Try another module or difficulty.");

  const defaultTime = input.mode === "mock" ? 2700 : null;
  const timeLimit = input.mode === "learning" || input.mode === "incorrect" || input.mode === "bookmarked"
    ? null
    : (input.timeLimitSeconds ?? defaultTime);

  const { data: attempt, error: createError } = await supabaseAdmin
    .from("exam_attempts")
    .insert({
      user_id: userId,
      module_id: input.moduleId ?? null,
      mode: input.mode,
      difficulty: input.difficulty ?? null,
      question_count: selectedIds.length,
      time_limit_seconds: timeLimit,
    })
    .select("id")
    .single();

  if (createError) throw new Error("Unable to start the exam. Please try again.");

  const { error: questionsError } = await supabaseAdmin.from("attempt_questions").insert(
    selectedIds.map((questionId, index) => ({
      attempt_id: attempt.id,
      question_id: questionId,
      position: index + 1,
    })),
  );

  if (questionsError) {
    await supabaseAdmin.from("exam_attempts").delete().eq("id", attempt.id);
    throw new Error("Unable to prepare the exam. Please try again.");
  }

  return { attemptId: attempt.id };
}

export async function getExamForUser(userId: string, attemptId: string): Promise<AttemptDetail> {
  const attempt = await getOwnedAttempt(userId, attemptId);
  const { data: attemptQuestions, error } = await supabaseAdmin
    .from("attempt_questions")
    .select("*")
    .eq("attempt_id", attemptId)
    .order("position", { ascending: true });
  if (error) throw new Error("Unable to load your saved answers.");

  const questionRows = await getQuestionsById(attemptQuestions.map((row) => row.question_id));
  const questionMap = new Map(questionRows.map((question) => [question.id, question]));
  const { data: bookmarks, error: bookmarkError } = await supabaseAdmin
    .from("bookmarks")
    .select("question_id")
    .eq("user_id", userId)
    .in("question_id", attemptQuestions.map((row) => row.question_id));
  if (bookmarkError) throw new Error("Unable to load question bookmarks.");
  const bookmarkedIds = new Set(bookmarks.map((bookmark) => bookmark.question_id));
  const questions = attemptQuestions.flatMap((attemptQuestion) => {
    const question = questionMap.get(attemptQuestion.question_id);
    if (!question) return [];
    const reveal = attempt.status === "submitted" || (attempt.mode === "learning" && attemptQuestion.is_correct !== null);
    return [toExamQuestion(question, attemptQuestion, reveal, bookmarkedIds.has(question.id))];
  });

  return { attempt: toAttemptSummary(attempt), questions };
}

export async function saveAnswerForUser(
  userId: string,
  input: { attemptId: string; questionId: string; answers: number[] },
): Promise<{ feedback: AnswerFeedback | null }> {
  const attempt = await getOwnedAttempt(userId, input.attemptId);
  if (attempt.status === "submitted") throw new Error("This exam has already been submitted.");

  const { data: attemptQuestion, error: attemptQuestionError } = await supabaseAdmin
    .from("attempt_questions")
    .select("*")
    .eq("attempt_id", input.attemptId)
    .eq("question_id", input.questionId)
    .maybeSingle();
  if (attemptQuestionError || !attemptQuestion) throw new Error("This question is not part of your exam.");

  const { data: question, error: questionError } = await supabaseAdmin
    .from("questions")
    .select("*")
    .eq("id", input.questionId)
    .single();
  if (questionError) throw new Error("Unable to validate this answer.");

  const options = stringArray(question.options);
  const answers = [...new Set(input.answers)].sort((a, b) => a - b);
  if (answers.some((answer) => !Number.isInteger(answer) || answer < 0 || answer >= options.length)) {
    throw new Error("The selected answer is not valid for this question.");
  }
  if (question.selection === "single" && answers.length > 1) {
    throw new Error("Select only one answer for this question.");
  }

  const correctAnswers = numberArray(question.correct_answers);
  const isCorrect = answers.length > 0 && sameAnswers(answers, correctAnswers);
  const learning = attempt.mode === "learning";
  const { error: updateError } = await supabaseAdmin
    .from("attempt_questions")
    .update({
      selected_answers: answers,
      answered_at: answers.length > 0 ? new Date().toISOString() : null,
      is_correct: learning ? (answers.length > 0 ? isCorrect : null) : null,
    })
    .eq("id", attemptQuestion.id);
  if (updateError) throw new Error("Your answer could not be saved. Please try again.");

  if (!learning) return { feedback: null };
  return {
    feedback: {
      isCorrect,
      correctAnswers,
      explanation: question.explanation,
      optionExplanations: stringArray(question.option_explanations),
      learningObjective: question.learning_objective,
      reference: question.reference,
    },
  };
}

export async function toggleFlagForUser(userId: string, attemptId: string, questionId: string): Promise<{ flagged: boolean }> {
  await getOwnedAttempt(userId, attemptId);
  const { data, error } = await supabaseAdmin
    .from("attempt_questions")
    .select("id, flagged")
    .eq("attempt_id", attemptId)
    .eq("question_id", questionId)
    .maybeSingle();
  if (error || !data) throw new Error("This question is not part of your exam.");
  const flagged = !data.flagged;
  const { error: updateError } = await supabaseAdmin.from("attempt_questions").update({ flagged }).eq("id", data.id);
  if (updateError) throw new Error("Unable to update the review flag.");
  return { flagged };
}

export async function submitExamForUser(userId: string, attemptId: string): Promise<{ attemptId: string }> {
  const attempt = await getOwnedAttempt(userId, attemptId);
  if (attempt.status === "submitted") return { attemptId };

  const { data: attemptQuestions, error } = await supabaseAdmin
    .from("attempt_questions")
    .select("*")
    .eq("attempt_id", attemptId)
    .order("position", { ascending: true });
  if (error) throw new Error("Unable to score this exam.");
  const questions = await getQuestionsById(attemptQuestions.map((row) => row.question_id));
  const questionMap = new Map(questions.map((question) => [question.id, question]));

  const scored = attemptQuestions.map((row) => {
    const question = questionMap.get(row.question_id);
    const isCorrect = question
      ? sameAnswers(numberArray(row.selected_answers), numberArray(question.correct_answers)) && numberArray(row.selected_answers).length > 0
      : false;
    return { row, isCorrect };
  });
  const correctCount = scored.filter((item) => item.isCorrect).length;
  const score = scored.length > 0 ? Math.round((correctCount / scored.length) * 10000) / 100 : 0;

  const { error: scoreError } = await supabaseAdmin.from("attempt_questions").upsert(
    scored.map(({ row, isCorrect }) => ({
      id: row.id,
      attempt_id: row.attempt_id,
      question_id: row.question_id,
      position: row.position,
      selected_answers: row.selected_answers,
      flagged: row.flagged,
      answered_at: row.answered_at,
      is_correct: isCorrect,
    })),
  );
  if (scoreError) throw new Error("Unable to save the exam score.");

  const { error: submitError } = await supabaseAdmin
    .from("exam_attempts")
    .update({ status: "submitted", correct_count: correctCount, score, submitted_at: new Date().toISOString() })
    .eq("id", attemptId)
    .eq("user_id", userId)
    .eq("status", "in_progress");
  if (submitError) throw new Error("Unable to submit the exam. Please try again.");

  return { attemptId };
}
