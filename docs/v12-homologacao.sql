-- V12 rollout candidate; run first in isolated test database, not automatically in production.
begin;
create table if not exists public.gc_finance_v12 (
 id uuid primary key default gen_random_uuid(),
 coach_id uuid not null references public.profiles(id) on delete restrict,
 athlete uuid not null references public.profiles(id) on delete restrict,
 modality text not null check (modality in ('personal','consultoria')),
 amount_cents integer not null check(amount_cents between 1 and 100000000),
 due_on date not null, description text not null check(length(description) between 1 and 200),
 state text not null default 'pending' check(state in ('pending','paid','cancelled')),
 paid_at timestamptz,
 created_at timestamptz not null default now(),
 check((state='paid')=(paid_at is not null))
);
alter table public.gc_finance_v12 enable row level security;
revoke all on public.gc_finance_v12 from anon, authenticated;
grant select,insert,update on public.gc_finance_v12 to authenticated;
create index if not exists gc_finance_v12_due_idx on public.gc_finance_v12(coach_id,due_on);
drop policy if exists gc_finance_v12_read on public.gc_finance_v12;
create policy gc_finance_v12_read on public.gc_finance_v12 for select to authenticated
 using (coach_id=(select auth.uid()) and (select public.is_coach()));
drop policy if exists gc_finance_v12_insert on public.gc_finance_v12;
create policy gc_finance_v12_insert on public.gc_finance_v12 for insert to authenticated
 with check (coach_id=(select auth.uid()) and (select public.is_coach()) and state='pending' and exists(select 1 from public.profiles p where p.id=athlete and p.coach=false));
drop policy if exists gc_finance_v12_update on public.gc_finance_v12;
create policy gc_finance_v12_update on public.gc_finance_v12 for update to authenticated
 using (coach_id=(select auth.uid()) and (select public.is_coach()))
 with check (coach_id=(select auth.uid()) and (select public.is_coach()) and exists(select 1 from public.profiles p where p.id=athlete and p.coach=false));
-- Keep recorded invoice identity and value immutable through the data API.
revoke update on public.gc_finance_v12 from authenticated;
grant update(state,paid_at) on public.gc_finance_v12 to authenticated;
-- Existing message table has RLS; add to publication only if absent.
do $$ begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime')
 and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='gc_messages') then
  alter publication supabase_realtime add table public.gc_messages;
 end if;
end $$;
commit;
