CREATE TABLE IF NOT EXISTS gc_private.gc_release_video_recovery (
 exercise_id uuid PRIMARY KEY,
 previous_video_path text NOT NULL,
 reason text NOT NULL,
 recorded_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE gc_private.gc_release_video_recovery ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON gc_private.gc_release_video_recovery FROM PUBLIC,anon,authenticated;
WITH missing AS (
 SELECT x.id,x.video_path FROM public.gr6_exercises x
 WHERE x.name='Abdução de quadril na polia' AND x.equipment='Polia'
 AND nullif(trim(x.video_path),'') IS NOT NULL
 AND EXISTS(SELECT 1 FROM storage.buckets WHERE id='gr6-exercise-videos')
 AND NOT EXISTS(SELECT 1 FROM storage.objects o WHERE o.bucket_id='gr6-exercise-videos' AND o.name=x.video_path)
), saved AS (
 INSERT INTO gc_private.gc_release_video_recovery(exercise_id,previous_video_path,reason)
 SELECT id,video_path,'V173: storage object absent; exact exercise reference available' FROM missing
 ON CONFLICT (exercise_id) DO NOTHING
 RETURNING exercise_id,previous_video_path
)
UPDATE public.gr6_exercises x SET video_path=NULL
FROM saved s WHERE x.id=s.exercise_id AND x.video_path=s.previous_video_path
AND NOT EXISTS(SELECT 1 FROM storage.objects o WHERE o.bucket_id='gr6-exercise-videos' AND o.name=x.video_path);