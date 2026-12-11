alter table public.gr6_sessions add column performance jsonb;
create policy personal_insert on public.gr6_sessions for insert to authenticated
with check (public.is_coach() and exists(select 1 from public.gr6_plans p where p.id=gr6_sessions.plan_id and p.athlete=gr6_sessions.athlete));

create table public.gc_followup(
 id uuid primary key default gen_random_uuid(),
 athlete uuid not null references public.profiles(id) on delete cascade,
 author uuid not null default auth.uid() references public.profiles(id),
 created_at timestamptz not null default now(),
 kind text not null check(kind in ('check','review','video','photo','audio','mark')),
 payload jsonb not null check(jsonb_typeof(payload)='object' and pg_column_size(payload)<64000)
);
create index gc_followup_lookup on public.gc_followup(athlete,created_at desc);
alter table public.gc_followup enable row level security;
revoke all on public.gc_followup from public, anon,authenticated;
grant select,delete,insert(athlete,kind,payload) on public.gc_followup to authenticated;
create policy follow_read on public.gc_followup for select to authenticated using(athlete=auth.uid() or public.is_coach());
create policy follow_write on public.gc_followup for insert to authenticated with check(
 author=auth.uid() and (public.is_coach() or (athlete=auth.uid() and kind in ('check','video','photo') and public.member())));
create policy follow_remove on public.gc_followup for delete to authenticated using(author=auth.uid() or public.is_coach() or (athlete=auth.uid() and kind in ('video','photo','audio','mark')));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('gc-private','gc-private',false,52428800,array['video/mp4','video/webm','video/quicktime','audio/webm','audio/mp4','audio/mpeg','audio/ogg','audio/wav','image/jpeg','image/png','image/webp']);
create policy gc_media_read on storage.objects for select to authenticated using(
 bucket_id='gc-private' and (public.is_coach() or (public.member() and (storage.foldername(name))[1]=auth.uid()::text)));
create policy gc_media_write on storage.objects for insert to authenticated with check(
 bucket_id='gc-private' and (public.is_coach() or (public.member() and (storage.foldername(name))[1]=auth.uid()::text)));
create policy gc_media_remove on storage.objects for delete to authenticated using(
 bucket_id='gc-private' and (public.is_coach() or (public.member() and (storage.foldername(name))[1]=auth.uid()::text)));
