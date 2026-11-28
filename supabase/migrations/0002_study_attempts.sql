begin;
create table public.study_attempts (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 id uuid not null,
 topic text not null check(topic in ('sets','cases','model')),
 variant integer not null check(variant between 0 and 999),
 selected integer not null check(selected between 0 and 3),
 note text not null check(length(note)<=3000),
 cause text not null check(length(cause)<=80),
 assisted boolean not null,
 time bigint not null check(time>0),
 due bigint not null check(due>=time),
 primary key(user_id,id)
);
create index study_attempts_recent on public.study_attempts(user_id,time desc);
alter table public.study_attempts enable row level security;
revoke all on public.study_attempts from anon;
grant select,insert,update,delete on public.study_attempts to authenticated;
create policy own_attempts on public.study_attempts for all to authenticated
using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
commit;
