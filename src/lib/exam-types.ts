export type QuestionCategory = "multiple_choice" | "scenario" | "practical" | "true_false" | "sequencing";
export type Difficulty = "Beginner" | "Intermediate" | "Advanced";
export type ExamMode = "learning" | "practice" | "mock" | "practical" | "incorrect" | "bookmarked";
export type SelectionMode = "single" | "multiple";

export type AttemptSummary = {
  id: string;
  moduleId: number | null;
  mode: ExamMode;
  difficulty: Difficulty | null;
  status: "in_progress" | "submitted";
  questionCount: number;
  correctCount: number;
  score: number;
  timeLimitSeconds: number | null;
  startedAt: string;
  submittedAt: string | null;
};

export type ExamQuestion = {
  id: string;
  moduleId: number;
  category: QuestionCategory;
  difficulty: Difficulty;
  prompt: string;
  context: string;
  options: string[];
  selection: SelectionMode;
  estimatedSeconds: number;
  selectedAnswers: number[];
  flagged: boolean;
  bookmarked: boolean;
  isCorrect?: boolean | null;
  correctAnswers?: number[];
  explanation?: string;
  optionExplanations?: string[];
  learningObjective?: string;
  reference?: string;
};

export type AttemptDetail = {
  attempt: AttemptSummary;
  questions: ExamQuestion[];
};

export type ModulePerformance = {
  moduleId: number;
  answered: number;
  correct: number;
  percentage: number;
};

export type DashboardData = {
  totalAttempts: number;
  completedQuestions: number;
  incorrectQuestions: number;
  averageScore: number;
  passRate: number;
  bookmarkCount: number;
  strongestModule: number | null;
  weakestModule: number | null;
  modulePerformance: ModulePerformance[];
  recentAttempts: AttemptSummary[];
};

export type BookmarkItem = {
  questionId: string;
  moduleId: number;
  prompt: string;
  category: QuestionCategory;
  difficulty: Difficulty;
  createdAt: string;
};

export type AnswerFeedback = {
  isCorrect: boolean;
  correctAnswers: number[];
  explanation: string;
  optionExplanations: string[];
  learningObjective: string;
  reference: string;
};
