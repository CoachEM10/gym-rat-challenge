-- Additive migration: small, reviewed JPEG covers for the exercise library.
create table if not exists public.gc_exercise_covers (
 exercise_id uuid primary key references public.gr6_exercises(id) on delete cascade,
 image_data text not null check (length(image_data) between 40 and 90000 and image_data ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$'),
 updated_at timestamptz not null default now()
);
alter table public.gc_exercise_covers enable row level security;
revoke all on public.gc_exercise_covers from public,anon,authenticated;
grant select,insert,update on public.gc_exercise_covers to authenticated;
create policy gc_cover_read on public.gc_exercise_covers for select to authenticated using ((select public.member()));
create policy gc_cover_insert on public.gc_exercise_covers for insert to authenticated with check ((select public.is_coach()));
create policy gc_cover_update on public.gc_exercise_covers for update to authenticated using ((select public.is_coach())) with check ((select public.is_coach()));
