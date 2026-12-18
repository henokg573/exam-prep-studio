CREATE TABLE public.admin_users (
 user_id uuid PRIMARY KEY,
 role text NOT NULL DEFAULT 'admin' CHECK (role IN ('admin','superadmin')),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.admin_users TO authenticated;
GRANT ALL ON public.admin_users TO service_role;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own admin_users row" ON public.admin_users FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));