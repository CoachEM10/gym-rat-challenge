create table public.gc_attendance (
  athlete uuid primary key references public.profiles(id) on delete cascade,
  modality text not null check (modality in ('personal','consultoria'))
);
alter table public.gc_attendance enable row level security;
revoke all on public.gc_attendance from public, anon, authenticated;
grant select on public.gc_attendance to authenticated;
create policy own_modality on public.gc_attendance for select to authenticated
  using (athlete=(select auth.uid()) or (select public.is_coach()));

create function public.gc_assign(p_ids uuid[], p_modality text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if public.is_coach() is not true then raise exception 'Acesso negado'; end if;
  if p_modality is null or p_modality not in ('personal','consultoria') then
    raise exception 'Escolha Personal ou Consultoria';
  end if;
  if coalesce(cardinality(p_ids),0)=0 or
    (select count(*) from public.profiles where id=any(p_ids) and coach=false)<>cardinality(p_ids)
  then raise exception 'Seleção de alunos inválida'; end if;
  insert into public.gc_attendance(athlete,modality)
    select unnest(p_ids),p_modality
    on conflict (athlete) do update set modality=excluded.modality;
end $$;

create function public.gc_approve(p_id uuid, p_modality text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if public.is_coach() is not true then raise exception 'Acesso negado'; end if;
  perform public.gym_review_registration(p_id,true);
  perform public.gc_assign(array[p_id],p_modality);
end $$;
revoke all on function public.gc_assign(uuid[],text),public.gc_approve(uuid,text) from public,anon;
grant execute on function public.gc_assign(uuid[],text),public.gc_approve(uuid,text) to authenticated;
