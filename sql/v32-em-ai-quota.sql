-- Staged migration. Apply only after review, before activating the Edge Function.
begin;
create table if not exists public.gc_em_ai_quota (
  coach_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  requests integer not null check (requests between 1 and 10),
  primary key (coach_id,day)
);
alter table public.gc_em_ai_quota enable row level security;
revoke all on public.gc_em_ai_quota from public, anon, authenticated;
grant select,insert,update on public.gc_em_ai_quota to service_role;
create or replace function public.gc_em_ai_take_quota(p_coach uuid)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare taken integer;
begin
  insert into public.gc_em_ai_quota as q(coach_id,day,requests)
  values(p_coach,(now() at time zone 'America/Sao_Paulo')::date,1)
  on conflict(coach_id,day) do update set requests=q.requests+1 where q.requests<10
  returning requests into taken;
  return taken is not null;
end;
$$;
revoke all on function public.gc_em_ai_take_quota(uuid) from public, anon, authenticated;
grant execute on function public.gc_em_ai_take_quota(uuid) to service_role;
commit;
