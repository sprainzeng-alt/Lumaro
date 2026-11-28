-- Foundation v0.1. Apply once through Supabase migrations.
begin;
create table public.profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 nickname text not null check (char_length(nickname) between 1 and 30),
 grade text not null check (grade in ('高一','高二','高三')),
 textbook text not null default '人教A版 · 必修第一册',
 current_unit text not null default '未设置' check(current_unit in ('未设置','sets','quadratic','functions','exp-log','modelling','trigonometry')),
 subjects text[] not null default '{}' check(subjects <@ array['物理','化学','生物','政治','历史','地理']::text[] and cardinality(subjects)<=6),
 daily_minutes integer not null default 15 check(daily_minutes between 5 and 180),
 timezone text not null default 'Asia/Shanghai',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.materials (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 source_key text not null,
 title text not null,
 kind text not null check(kind in ('textbook','practice')),
 library_file_id text,
 page_count integer not null check(page_count>0),
 status text not null default 'extracted_needs_math_review' check(status in ('registered','extracted_needs_math_review','reviewed')),
 created_at timestamptz not null default now(),
 unique(user_id, source_key)
);
create table public.material_chunks (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null,
 source_key text not null,
 page integer not null check(page>0),
 text text not null,
 needs_math_review boolean not null default true,
 created_at timestamptz not null default now(),
 foreign key(user_id,source_key) references public.materials(user_id,source_key) on delete cascade,
 unique(user_id,source_key,page)
);
create table public.sessions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null default '新的学习',
 created_at timestamptz not null default now(),
 unique(user_id,id)
);
create table public.messages (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null,
 session_id uuid not null,
 role text not null check(role in ('user','assistant')),
 content text not null,
 request_id uuid not null,
 status text not null default 'pending' check(status in ('pending','complete','failed')),
 created_at timestamptz not null default now(),
 foreign key(user_id,session_id) references public.sessions(user_id,id) on delete cascade,
 unique(user_id,request_id,role)
);
create table public.plan_tasks (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null,
 status text not null default 'draft' check(status in ('draft','confirmed','done','cancelled')),
 due_at timestamptz,
 created_at timestamptz not null default now()
);
create index chunks_owner_source_page on public.material_chunks(user_id,source_key,page);
create index sessions_owner_created on public.sessions(user_id,created_at desc);
create index messages_owner_session on public.messages(user_id,session_id,created_at);
create index tasks_owner_due on public.plan_tasks(user_id,due_at);
create function public.touch_updated_at() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); return new; end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
do $$
declare t text;
begin
 foreach t in array array['profiles','materials','material_chunks','sessions','messages','plan_tasks'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon',t);
  execute format('grant select,insert,update,delete on public.%I to authenticated',t);
  execute format('create policy own_rows on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',t);
 end loop;
end $$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('study-private','study-private',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do nothing;
create policy study_files_select on storage.objects for select to authenticated
using(bucket_id='study-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy study_files_insert on storage.objects for insert to authenticated
with check(bucket_id='study-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy study_files_update on storage.objects for update to authenticated
using(bucket_id='study-private' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check(bucket_id='study-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy study_files_delete on storage.objects for delete to authenticated
using(bucket_id='study-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
commit;
