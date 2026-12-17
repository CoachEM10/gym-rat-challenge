-- V141.5: explicit review by appointed administrators; never promote a coach or grant athlete access.
create table public.gc_nutrition_reviewers (
 reviewer uuid primary key references public.profiles(id) on delete cascade,
 active boolean not null default true,
 appointed_at timestamptz not null default now()
);
alter table public.gc_nutrition_reviewers enable row level security;
revoke all on table public.gc_nutrition_reviewers from public,anon,authenticated;
grant select,insert,update,delete on public.gc_nutrition_reviewers to service_role;
alter table public.gc_nutrition_professional_requests
 add column reviewed_by uuid references public.profiles(id) on delete set null;
create unique index gc_nutrition_professionals_crn_unique on public.gc_nutrition_professionals (upper(regexp_replace(crn,'[^[:alnum:]]','','g')));

-- Private privileged transaction; the wrapper and helper both require authenticated caller identity.
create schema if not exists gc_private;
revoke all on schema gc_private from public,anon,authenticated;
grant usage on schema gc_private to authenticated;
create or replace function gc_private.gc_approve_nutrition_professional(p_reviewer uuid,p_request uuid,p_attested boolean)
returns text language plpgsql security definer set search_path='' as $$
declare r public.gc_nutrition_professional_requests%rowtype;
        u auth.users%rowtype;
        credential public.gc_nutrition_professionals%rowtype;
        canonical text;
begin
 if auth.uid() is null or p_reviewer is distinct from auth.uid() or p_attested is distinct from true or not exists (
  select 1 from public.gc_nutrition_reviewers a join public.profiles p on p.id=a.reviewer
  where a.reviewer=p_reviewer and a.active and p.coach
 ) then return 'forbidden'; end if;
 select * into r from public.gc_nutrition_professional_requests where id=p_request and requested_by=p_reviewer for update;
 if not found then return 'unavailable'; end if;
 if r.status='verified' and r.professional_id=r.accepted_by then return 'already_verified'; end if;
 if r.status<>'pending' or r.accepted_at is null or r.accepted_by is null or r.accepted_by=p_reviewer then return 'not_ready'; end if;
 select * into u from auth.users where id=r.accepted_by;
 if not found or u.email_confirmed_at is null or lower(btrim(u.email)) is distinct from r.email then return 'account_mismatch'; end if;
 if char_length(r.name)>120 then return 'invalid_name'; end if;
 canonical:='CRN-'||r.crn_region||' '||r.crn_number;
 -- An accepted professional may have an Auth account but no app profile yet.
 insert into public.profiles(id,name,coach) values(r.accepted_by,r.name,false) on conflict(id) do nothing;
 insert into public.gc_nutrition_professionals(professional,name,crn,verified_at,active)
 values(r.accepted_by,r.name,canonical,now(),true) on conflict(professional) do nothing;
 select * into credential from public.gc_nutrition_professionals where professional=r.accepted_by;
 if not found or credential.crn<>canonical or not credential.active then
  raise exception 'Credential conflict' using errcode='23505';
 end if;
 update public.gc_nutrition_professional_requests set status='verified',reviewed_at=now(),reviewed_by=p_reviewer,
  professional_id=r.accepted_by,review_note='Conferência manual declarada pelo revisor: nome, CRN e inscrição ativa na consulta oficial CFN/CRN.'
 where id=r.id;
 return 'verified';
exception when unique_violation then return 'credential_conflict';
end;
$$;
revoke all on function gc_private.gc_approve_nutrition_professional(uuid,uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function gc_private.gc_approve_nutrition_professional(uuid,uuid,boolean) to authenticated;
create function public.gc_approve_nutrition_professional(p_reviewer uuid,p_request uuid,p_attested boolean)
returns text language sql security invoker set search_path='' as $$
 select gc_private.gc_approve_nutrition_professional(p_reviewer,p_request,p_attested)
$$;
revoke all on function public.gc_approve_nutrition_professional(uuid,uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function public.gc_approve_nutrition_professional(uuid,uuid,boolean) to authenticated;
-- Reviewer can read only her/his own registration of administrative permission.
grant select (reviewer,active) on public.gc_nutrition_reviewers to authenticated;
create policy gc_nutrition_reviewer_self on public.gc_nutrition_reviewers for select to authenticated using (reviewer=(select auth.uid()) and active);
