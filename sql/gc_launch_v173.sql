CREATE TABLE public.gc_launch_pilots (
 coach_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 athlete_ids uuid[] NOT NULL DEFAULT ARRAY[]::uuid[],
 starts_on date,
 completed_on date,
 consent_confirmed boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK (cardinality(athlete_ids) <= 5 AND array_position(athlete_ids,NULL::uuid) IS NULL),
 CHECK (starts_on IS NULL OR (cardinality(athlete_ids)=5 AND consent_confirmed)),
 CHECK (completed_on IS NULL OR (starts_on IS NOT NULL AND completed_on>=starts_on+6))
);
CREATE TABLE public.gc_launch_media_checks (
 coach_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 exercise_id uuid NOT NULL REFERENCES public.gr6_exercises(id) ON DELETE CASCADE,
 source_key text NOT NULL CHECK (char_length(source_key) between 1 and 600),
 state text NOT NULL CHECK (state IN ('approved','issue')),
 checked_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(coach_id,exercise_id)
);
ALTER TABLE public.gc_launch_pilots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gc_launch_media_checks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gc_launch_pilots, public.gc_launch_media_checks FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gc_launch_pilots, public.gc_launch_media_checks TO authenticated;
CREATE POLICY launch_pilot_owner ON public.gc_launch_pilots FOR ALL TO authenticated USING (coach_id=(SELECT auth.uid()) AND (SELECT public.is_coach())) WITH CHECK (coach_id=(SELECT auth.uid()) AND (SELECT public.is_coach()));
CREATE POLICY launch_media_owner ON public.gc_launch_media_checks FOR ALL TO authenticated USING (coach_id=(SELECT auth.uid()) AND (SELECT public.is_coach())) WITH CHECK (coach_id=(SELECT auth.uid()) AND (SELECT public.is_coach()));
