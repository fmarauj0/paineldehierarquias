CREATE TABLE public.hierarchy_sources (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 filename text NOT NULL CHECK (length(filename) BETWEEN 1 AND 200),
 employees jsonb NOT NULL CHECK (jsonb_typeof(employees) = 'array' AND jsonb_array_length(employees) BETWEEN 1 AND 20000),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.hierarchy_sources TO anon, authenticated;
GRANT ALL ON public.hierarchy_sources TO service_role;
ALTER TABLE public.hierarchy_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public shared snapshots" ON public.hierarchy_sources FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Create immutable snapshots" ON public.hierarchy_sources FOR INSERT TO anon, authenticated WITH CHECK (true);