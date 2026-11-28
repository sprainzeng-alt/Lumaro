begin;
alter table public.study_attempts drop constraint study_attempts_cause_check;
alter table public.study_attempts add constraint study_attempts_cause_check check(length(cause)<=180);
alter table public.study_attempts add column voided boolean not null default false;
alter table public.study_attempts add column "correctedAt" bigint check ("correctedAt">0);
create table public.review_plans (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  started bigint not null check(started>0),
  items text[] not null check(cardinality(items) between 1 and 3 and items <@ array['sets','cases','model']::text[]),
  "scheduledFor" date not null,
  minutes integer not null check(minutes between 5 and 180 and minutes >= cardinality(items)*5),
  updated_at timestamptz not null default now()
);
create trigger review_plans_touch before update on public.review_plans for each row execute function public.touch_updated_at();
alter table public.review_plans enable row level security;
revoke all on public.review_plans from anon;
grant select,insert,update,delete on public.review_plans to authenticated;
create policy own_review_plans on public.review_plans for all to authenticated
using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
commit;
