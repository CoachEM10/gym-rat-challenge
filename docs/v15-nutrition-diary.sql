create table if not exists public.gc_nutrition_diary_v15 (
 athlete uuid not null references public.profiles(id) on delete cascade,
 plan_id uuid not null references public.gc_nutrition_plans(id) on delete cascade,
 day date not null,
 meal_index integer not null check (meal_index between 0 and 99),
 status text not null check(status in ('as_planned','alternative','different','skipped')),
 note text not null default '' check (char_length(note)<=500),
 updated_at timestamptz not null default now(),
 primary key(athlete,plan_id,day,meal_index)
);
alter table public.gc_nutrition_diary_v15 enable row level security;
revoke all on public.gc_nutrition_diary_v15 from public,anon,authenticated;
grant select,insert on public.gc_nutrition_diary_v15 to authenticated;
grant update(status,note,updated_at) on public.gc_nutrition_diary_v15 to authenticated;
create policy gc_diary_read_v15 on public.gc_nutrition_diary_v15 for select to authenticated using (
 athlete=(select auth.uid()) or exists(select 1 from public.gc_nutrition_plans p where p.id=plan_id and p.athlete=gc_nutrition_diary_v15.athlete and p.professional=(select auth.uid()) and p.published)
);
create policy gc_diary_insert_v15 on public.gc_nutrition_diary_v15 for insert to authenticated with check (
 athlete=(select auth.uid()) and day=(now() at time zone 'America/Sao_Paulo')::date and exists(select 1 from public.gc_nutrition_plans p where p.id=plan_id and p.athlete=gc_nutrition_diary_v15.athlete and p.published and meal_index<jsonb_array_length(p.payload->'meals'))
);
create policy gc_diary_update_v15 on public.gc_nutrition_diary_v15 for update to authenticated using (
 athlete=(select auth.uid()) and day=(now() at time zone 'America/Sao_Paulo')::date
) with check (
 athlete=(select auth.uid()) and day=(now() at time zone 'America/Sao_Paulo')::date and exists(select 1 from public.gc_nutrition_plans p where p.id=plan_id and p.athlete=gc_nutrition_diary_v15.athlete and p.published and meal_index<jsonb_array_length(p.payload->'meals'))
);