import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { LoaderCircle, Play } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { startExam } from "@/lib/exam.functions";
import type { Difficulty, ExamMode } from "@/lib/exam-types";

export function StartExamButton({
  mode,
  moduleId,
  difficulty,
  questionCount,
  timeLimitSeconds,
  children,
  showIcon = true,
  ...buttonProps
}: ButtonProps & {
  mode: ExamMode;
  moduleId?: number | undefined;
  difficulty?: Difficulty;
  questionCount?: number;
  timeLimitSeconds?: number;
  showIcon?: boolean;
}) {
  const start = useServerFn(startExam);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: start,
    onSuccess: async ({ attemptId }) => {
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      await navigate({ to: "/exam/$attemptId", params: { attemptId } });
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <Button
      {...buttonProps}
      disabled={mutation.isPending || buttonProps.disabled}
      onClick={() =>
        mutation.mutate({
          data: {
            mode,
            ...(moduleId === undefined ? {} : { moduleId }),
            ...(difficulty === undefined ? {} : { difficulty }),
            ...(questionCount === undefined ? {} : { questionCount }),
            ...(timeLimitSeconds === undefined ? {} : { timeLimitSeconds }),
          },
        })
      }
    >
      {mutation.isPending ? <LoaderCircle className="animate-spin" /> : showIcon ? <Play /> : null}
      {mutation.isPending ? "Preparing…" : children}
    </Button>
  );
}
