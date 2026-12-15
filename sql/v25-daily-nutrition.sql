create table public.gc_daily_nutrition_v25 (
 athlete uuid not null references public.profiles(id) on delete cascade,
 day date not null default ((now() at time zone 'America/Sao_Paulo')::date),
 water_ml integer check(water_ml between 0 and 10000),
 water_goal_ml integer check(water_goal_ml between 1 and 10000),
 hunger smallint check(hunger between 0 and 10),
 satiety smallint check(satiety between 0 and 10),
 energy smallint check(energy between 0 and 10),
 note text check(char_length(note)<=500),
 updated_at timestamptz not null default now(),
 primary key(athlete,day)
);
alter table public.gc_daily_nutrition_v25 enable row level security;
revoke all on public.gc_daily_nutrition_v25 from public,anon,authenticated;
grant select,insert,update on public.gc_daily_nutrition_v25 to authenticated;
create policy gc25_own_read on public.gc_daily_nutrition_v25 for select to authenticated using (athlete=(select auth.uid()) and (select member()));
create policy gc25_own_insert on public.gc_daily_nutrition_v25 for insert to authenticated with check(athlete=(select auth.uid()) and (select member()) and not (select is_coach()) and day=((now() at time zone 'America/Sao_Paulo')::date));
create policy gc25_own_update on public.gc_daily_nutrition_v25 for update to authenticated using(athlete=(select auth.uid()) and (select member()) and day=((now() at time zone 'America/Sao_Paulo')::date)) with check(athlete=(select auth.uid()) and (select member()) and not (select is_coach()) and day=((now() at time zone 'America/Sao_Paulo')::date));
create policy gc25_prof_read on public.gc_daily_nutrition_v25 for select to authenticated using ((select is_coach()) and exists(select 1 from public.gc_nutrition_professionals np where np.professional=(select auth.uid()) and np.active) and exists(select 1 from public.gc_nutrition_consent c where c.athlete=gc_daily_nutrition_v25.athlete and c.allowed) and exists(select 1 from public.gc_nutrition_plans p where p.athlete=gc_daily_nutrition_v25.athlete and p.professional=(select auth.uid()) and p.published));
