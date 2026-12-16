CREATE TABLE public.modules (
  id integer PRIMARY KEY,
  title text NOT NULL,
  short_title text NOT NULL,
  description text NOT NULL,
  hours integer NOT NULL,
  topics text[] NOT NULL DEFAULT '{}'
);
GRANT SELECT ON public.modules TO anon, authenticated;
GRANT ALL ON public.modules TO service_role;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read modules" ON public.modules FOR SELECT TO anon USING (true);
CREATE POLICY "Registered users can read modules" ON public.modules FOR SELECT TO authenticated USING (true);

CREATE TABLE public.questions (
  id text PRIMARY KEY,
  module_id integer NOT NULL REFERENCES public.modules(id) ON DELETE RESTRICT,
  category text NOT NULL CHECK (category IN ('multiple_choice', 'scenario', 'practical', 'true_false', 'sequencing')),
  difficulty text NOT NULL CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  prompt text NOT NULL,
  context text NOT NULL DEFAULT '',
  options jsonb NOT NULL,
  selection text NOT NULL DEFAULT 'single' CHECK (selection IN ('single', 'multiple')),
  correct_answers jsonb NOT NULL,
  explanation text NOT NULL,
  option_explanations jsonb NOT NULL,
  learning_objective text NOT NULL,
  reference text NOT NULL DEFAULT '',
  estimated_seconds integer NOT NULL DEFAULT 60,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.questions TO service_role;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
CREATE INDEX questions_module_id_idx ON public.questions (module_id);
CREATE INDEX questions_category_idx ON public.questions (category);
CREATE INDEX questions_difficulty_idx ON public.questions (difficulty);

CREATE TABLE public.exam_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  module_id integer REFERENCES public.modules(id) ON DELETE RESTRICT,
  mode text NOT NULL CHECK (mode IN ('learning', 'practice', 'mock', 'practical', 'incorrect', 'bookmarked')),
  difficulty text CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted')),
  question_count integer NOT NULL,
  correct_count integer NOT NULL DEFAULT 0,
  score numeric(5,2) NOT NULL DEFAULT 0,
  time_limit_seconds integer,
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz
);
GRANT SELECT ON public.exam_attempts TO authenticated;
GRANT ALL ON public.exam_attempts TO service_role;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own attempts" ON public.exam_attempts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX exam_attempts_user_started_idx ON public.exam_attempts (user_id, started_at desc);
CREATE INDEX exam_attempts_module_id_idx ON public.exam_attempts (module_id);

CREATE TABLE public.attempt_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
  question_id text NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
  position integer NOT NULL,
  selected_answers jsonb NOT NULL DEFAULT '[]',
  is_correct boolean,
  flagged boolean NOT NULL DEFAULT false,
  answered_at timestamptz,
  UNIQUE (attempt_id, question_id),
  UNIQUE (attempt_id, position)
);
GRANT ALL ON public.attempt_questions TO service_role;
ALTER TABLE public.attempt_questions ENABLE ROW LEVEL SECURITY;
CREATE INDEX attempt_questions_question_id_idx ON public.attempt_questions (question_id);
CREATE INDEX attempt_questions_attempt_position_idx ON public.attempt_questions (attempt_id, position);
CREATE INDEX attempt_questions_incorrect_idx ON public.attempt_questions (question_id, is_correct) WHERE is_correct = false;

CREATE TABLE public.bookmarks (
  user_id uuid NOT NULL,
  question_id text NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, question_id)
);
GRANT SELECT, INSERT, DELETE ON public.bookmarks TO authenticated;
GRANT ALL ON public.bookmarks TO service_role;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own bookmarks" ON public.bookmarks FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users can create their own bookmarks" ON public.bookmarks FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users can delete their own bookmarks" ON public.bookmarks FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX bookmarks_question_id_idx ON public.bookmarks (question_id);

INSERT INTO public.modules (id, title, short_title, description, hours, topics) VALUES
(1, 'Cybersecurity Governance, Officer & Practitioner Roles, and Frameworks', 'Governance & Frameworks', 'Connect governance accountability with hands-on security execution across recognized frameworks.', 2, ARRAY['Roles and accountability', 'NIST CSF 2.0', 'ISO/IEC 27001:2022', 'RACI and reporting lines']),
(2, 'Information Security Policies, Standards, Procedures & Secure-by-Design', 'Policies & Secure Design', 'Build and maintain a practical security document hierarchy and embed security early.', 3, ARRAY['Policy lifecycle', 'ISMS documentation', 'Statement of Applicability', 'Secure-by-design']),
(3, 'Organizational Cybersecurity Risk Management & Threat Modeling', 'Risk & Threat Modeling', 'Assess assets, threats and business impact, then prioritize risk treatment with clear ownership.', 3, ARRAY['Asset criticality', 'Risk matrices', 'Threat modeling', 'Risk treatment plans']),
(4, 'Security Controls, IAM, and Hardening (OS, Network, Cloud & Apps)', 'Controls, IAM & Hardening', 'Apply layered controls, robust identity practices and secure configuration across environments.', 4, ARRAY['RBAC and PAM', 'MFA and least privilege', 'Network segmentation', 'OS, cloud and app hardening']),
(5, 'Vulnerability Identification, Analysis & Penetration Testing Foundations', 'Vulnerability & Pentesting', 'Validate weaknesses, prioritize remediation and understand authorized penetration testing.', 3, ARRAY['Vulnerability lifecycle', 'Scan validation', 'Risk-based prioritization', 'Rules of engagement']),
(6, 'Security Monitoring, Log Analysis, SIEM & Threat Hunting', 'SIEM & Threat Hunting', 'Correlate security telemetry, triage alerts and investigate hypothesis-led threat hunts.', 4, ARRAY['Windows and Linux logs', 'SIEM correlation', 'Alert triage', 'Threat hunting']),
(7, 'Incident Response, Evidence Preservation & Digital Forensics Basics', 'Incident Response & Forensics', 'Contain incidents, coordinate escalation and preserve evidence with sound forensic practice.', 4, ARRAY['Incident lifecycle', 'Severity and escalation', 'Containment', 'Chain of custody']),
(8, 'Business Continuity, Disaster Recovery & Backup Resilience', 'Continuity & Recovery', 'Align recovery objectives, resilient backups and restoration testing with business needs.', 2, ARRAY['BIA', 'RTO and RPO', 'Immutable backups', 'Restoration testing']),
(9, 'Security Awareness, Culture & Practitioner Skill Sustainment', 'Awareness & Culture', 'Measure secure behavior, deliver role-based awareness and sustain practitioner skills.', 2, ARRAY['Phishing simulations', 'Behavioral metrics', 'Security culture', 'Continuous learning']),
(10, 'Compliance Monitoring, Auditing & Cybersecurity Reporting', 'Compliance & Reporting', 'Collect audit evidence, manage corrective actions and communicate security performance.', 3, ARRAY['Evidence review', 'CAPA', 'Audit findings', 'KPIs and KRIs']),
(11, 'Integrated Capstone Lab & Final Assessment', 'Integrated Capstone', 'Synthesize governance, technical operations, response and reporting in realistic cases.', 2, ARRAY['Integrated risk review', 'Operational action plan', 'Incident coordination', 'Executive reporting']);