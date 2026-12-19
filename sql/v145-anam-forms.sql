-- V145: reusable complementary questionnaires, scoped to the author and assigned member.
create table public.gc_anam_forms_v145 (
 id uuid primary key default gen_random_uuid(),
 coach_id uuid not null references public.profiles(id) on delete cascade,
 athlete uuid unique references public.profiles(id) on delete cascade,
 title text not null check (length(btrim(title)) between 1 and 100),
 questions jsonb not null check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) <= 12 and octet_length(questions::text) <= 16000),
 updated_at timestamptz not null default now()
);
create index gc_anam_forms_v145_coach_updated_idx on public.gc_anam_forms_v145(coach_id,updated_at desc);
alter table public.gc_anam_forms_v145 enable row level security;
revoke all on public.gc_anam_forms_v145 from public, anon;
grant select, insert, update on public.gc_anam_forms_v145 to authenticated;
create policy "Form owner or assigned member reads" on public.gc_anam_forms_v145 for select to authenticated
 using ((coach_id=(select auth.uid()) and (select public.is_coach())) or (athlete=(select auth.uid()) and (select public.member())));
create policy "Coach creates own forms" on public.gc_anam_forms_v145 for insert to authenticated
 with check (coach_id=(select auth.uid()) and (select public.is_coach()) and (athlete is null or exists(select 1 from public.profiles p where p.id=athlete and p.coach=false)));
create policy "Coach edits own forms" on public.gc_anam_forms_v145 for update to authenticated
 using (coach_id=(select auth.uid()) and (select public.is_coach()))
 with check (coach_id=(select auth.uid()) and (select public.is_coach()) and (athlete is null or exists(select 1 from public.profiles p where p.id=athlete and p.coach=false)));
