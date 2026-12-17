-- V141.3: professional registration requests, not automatic credential activation.
create table if not exists public.gc_nutrition_professional_requests (
  id uuid primary key default gen_random_uuid(),
  requested_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 3 and 150),
  email text not null check (char_length(email) between 5 and 254 and email = lower(btrim(email)) and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  crn_region smallint not null check (crn_region between 1 and 99),
  crn_number text not null check (char_length(crn_number) between 2 and 24 and crn_number ~ '^[0-9][0-9A-Z/-]+$'),
  status text not null default 'pending' check (status in ('pending','verified','rejected','cancelled')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  professional_id uuid references auth.users(id) on delete cascade,
  review_note text check (char_length(review_note) <= 500),
  constraint gc_nutrition_request_review_check check (
    (status in ('pending','cancelled') and reviewed_at is null and professional_id is null and review_note is null)
    or (status = 'rejected' and reviewed_at is not null and professional_id is null)
    or (status = 'verified' and reviewed_at is not null and professional_id is not null)
  )
);
create index if not exists gc_nutrition_request_owner_created on public.gc_nutrition_professional_requests(requested_by,created_at desc);
create unique index if not exists gc_nutrition_request_pending_crn on public.gc_nutrition_professional_requests(requested_by,crn_region,crn_number) where status = 'pending';
alter table public.gc_nutrition_professional_requests enable row level security;
revoke all on table public.gc_nutrition_professional_requests from public,anon,authenticated;
grant select on table public.gc_nutrition_professional_requests to authenticated;
grant insert (name,email,crn_region,crn_number) on public.gc_nutrition_professional_requests to authenticated;
grant update (status) on public.gc_nutrition_professional_requests to authenticated;
grant select,insert,update,delete on public.gc_nutrition_professional_requests to service_role;
create policy gc_nutrition_request_read_own on public.gc_nutrition_professional_requests
 for select to authenticated using (requested_by = (select auth.uid()) and (select public.is_coach()));
create policy gc_nutrition_request_submit_pending on public.gc_nutrition_professional_requests
 for insert to authenticated with check (requested_by = (select auth.uid()) and (select public.is_coach()) and status = 'pending' and reviewed_at is null and professional_id is null and review_note is null);
create policy gc_nutrition_request_cancel_own on public.gc_nutrition_professional_requests
 for update to authenticated using (requested_by = (select auth.uid()) and (select public.is_coach()) and status = 'pending') with check (requested_by = (select auth.uid()) and (select public.is_coach()) and status = 'cancelled' and reviewed_at is null and professional_id is null and review_note is null);
