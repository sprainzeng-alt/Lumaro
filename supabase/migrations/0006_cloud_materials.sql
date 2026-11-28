begin;
create table public.library_materials (
 id text not null check (length(id) between 1 and 100 and id ~ '^[a-zA-Z0-9_-]+$'),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 title text not null check(length(title) between 1 and 120),
 chapter text not null default '' check(length(chapter)<=80),
 tags text not null default '' check(length(tags)<=160),
 page text not null default '' check(length(page)<=60),
 name text not null check(length(name) between 1 and 255),
 kind text not null check(kind in ('image','text','pdf')),
 size integer not null check(size between 1 and 20971520),
 object_path text not null unique,
 archived boolean not null default false,
 created_at timestamptz not null default now(),
 primary key(user_id,id),
 check(object_path = user_id::text || '/' || id)
);
alter table public.library_materials enable row level security;
revoke all on public.library_materials from anon;
grant select,insert,update on public.library_materials to authenticated;
create policy library_own on public.library_materials for all to authenticated
using (user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('library-private','library-private',false,20971520,array['image/jpeg','image/png','image/webp','image/gif','text/plain','text/markdown','application/pdf'])
on conflict(id) do nothing;
create policy library_files_read on storage.objects for select to authenticated
using(bucket_id='library-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy library_files_insert on storage.objects for insert to authenticated
with check(bucket_id='library-private' and (storage.foldername(name))[1]=(select auth.uid())::text);

commit;
