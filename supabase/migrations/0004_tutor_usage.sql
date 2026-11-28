begin;
-- Authenticated users can reserve one of 30 model attempts per UTC day.
-- Failed upstream attempts also count, preventing retry storms from bypassing limits.
create table public.tutor_daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_day date not null,
  calls integer not null check (calls between 1 and 30),
  primary key (user_id, usage_day)
);
alter table public.tutor_daily_usage enable row level security;
revoke all on public.tutor_daily_usage from anon, authenticated;
grant select on public.tutor_daily_usage to authenticated;
create policy tutor_usage_read_own on public.tutor_daily_usage
  for select to authenticated using (user_id = (select auth.uid()));

create function public.reserve_tutor_usage() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  updated integer;
begin
  if actor is null then raise exception 'Authentication required'; end if;
  insert into public.tutor_daily_usage(user_id, usage_day, calls)
  values (actor, (now() at time zone 'UTC')::date, 1)
  on conflict (user_id, usage_day) do update
    set calls = public.tutor_daily_usage.calls + 1
    where public.tutor_daily_usage.calls < 30
  returning calls into updated;
  return updated is not null;
end;
$$;
revoke all on function public.reserve_tutor_usage() from public, anon;
grant execute on function public.reserve_tutor_usage() to authenticated;

commit;
