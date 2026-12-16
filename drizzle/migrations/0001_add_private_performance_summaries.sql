CREATE OR REPLACE FUNCTION public.get_my_module_performance()
RETURNS TABLE (module_id integer, answered bigint, correct bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT q.module_id,
         COUNT(aq.id) AS answered,
         COUNT(aq.id) FILTER (WHERE aq.is_correct = true) AS correct
  FROM public.attempt_questions aq
  JOIN public.exam_attempts ea ON ea.id = aq.attempt_id
  JOIN public.questions q ON q.id = aq.question_id
  WHERE ea.user_id = (select auth.uid())
    AND ea.status = 'submitted'
    AND aq.is_correct IS NOT NULL
  GROUP BY q.module_id
  ORDER BY q.module_id;
$$;
REVOKE EXECUTE ON FUNCTION public.get_my_module_performance() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_my_module_performance() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_my_dashboard_stats()
RETURNS TABLE (
  total_attempts bigint,
  average_score numeric,
  pass_rate numeric,
  completed_questions bigint,
  incorrect_questions bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    (SELECT COUNT(*) FROM public.exam_attempts
      WHERE user_id = (select auth.uid()) AND status = 'submitted') AS total_attempts,
    COALESCE((SELECT AVG(score) FROM public.exam_attempts
      WHERE user_id = (select auth.uid()) AND status = 'submitted'), 0) AS average_score,
    COALESCE((SELECT AVG(CASE WHEN score >= 70 THEN 100.0 ELSE 0.0 END)
      FROM public.exam_attempts
      WHERE user_id = (select auth.uid()) AND status = 'submitted'), 0) AS pass_rate,
    (SELECT COUNT(aq.id) FROM public.attempt_questions aq
      JOIN public.exam_attempts ea ON ea.id = aq.attempt_id
      WHERE ea.user_id = (select auth.uid()) AND ea.status = 'submitted'
        AND aq.is_correct IS NOT NULL) AS completed_questions,
    (SELECT COUNT(aq.id) FROM public.attempt_questions aq
      JOIN public.exam_attempts ea ON ea.id = aq.attempt_id
      WHERE ea.user_id = (select auth.uid()) AND ea.status = 'submitted'
        AND aq.is_correct = false) AS incorrect_questions;
$$;
REVOKE EXECUTE ON FUNCTION public.get_my_dashboard_stats() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_my_dashboard_stats() TO authenticated, service_role;