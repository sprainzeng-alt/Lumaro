begin;
-- Small-scale first release: inline private image data, 4 MiB per item.
create function public.valid_question_payload(p jsonb, is_note boolean) returns boolean
language plpgsql immutable set search_path = public as $$
declare k text; photo jsonb; ref jsonb; lim integer;
begin
 if jsonb_typeof(p) <> 'object' or octet_length(p::text)>4194304 then return false; end if;
 for k in select jsonb_object_keys(p) loop
  if not (k = any(array['question','work','photos','scope','mode','reply','sourceReference'])) and
     not (is_note and k = any(array['id','time','topic','cause','voided','correctedAt'])) then return false; end if;
 end loop;
 foreach k in array array['question','work','scope','mode','reply'] loop
  if jsonb_typeof(p->k) is distinct from 'string' then return false; end if;
  lim := case k when 'question' then 10000 when 'work' then 3000 when 'reply' then 30000 else 200 end;
  if length(p->>k)>lim then return false; end if;
 end loop;
 if p->>'mode' not in ('提示','检查步骤','完整解析') then return false; end if;
 if jsonb_typeof(p->'photos') is distinct from 'array' then return false; end if;
 if jsonb_array_length(p->'photos')>5 then return false; end if;
 for photo in select jsonb_array_elements(p->'photos') loop
  if jsonb_typeof(photo) <> 'object' or not photo ?& array['id','original','view'] then return false; end if;
  if (select count(*) from jsonb_object_keys(photo))<>3 then return false; end if;
  if jsonb_typeof(photo->'id') <> 'string' then return false; end if;
  perform (photo->>'id')::uuid;
  foreach k in array array['original','view'] loop
   if jsonb_typeof(photo->k) <> 'string' or length(photo->>k)>2000000 or
      (photo->>k) !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$' then return false; end if;
  end loop;
 end loop;
 if p ? 'sourceReference' then
  ref:=p->'sourceReference';
  if jsonb_typeof(ref)<>'object' or not ref ?& array['materialId','title','fileName','chapter','page','excerpt'] then return false; end if;
  if (select count(*) from jsonb_object_keys(ref))<>6 then return false; end if;
  foreach k in array array['materialId','title','fileName','chapter','page','excerpt'] loop
   lim:=case k when 'materialId' then 200 when 'page' then 100 when 'excerpt' then 10000 else 300 end;
   if jsonb_typeof(ref->k)<>'string' or length(ref->>k)>lim then return false; end if;
  end loop;
 end if;
 if is_note then
  if not p ?& array['id','time','topic','cause'] or length(btrim(p->>'question'))=0 then return false; end if;
  if jsonb_typeof(p->'id')<>'string' or jsonb_typeof(p->'cause')<>'string' or length(p->>'cause')>180 then return false; end if;
  perform (p->>'id')::uuid;
  if p->>'topic' not in ('other','sets','cases','model') or jsonb_typeof(p->'topic')<>'string' then return false; end if;
  foreach k in array array['time','correctedAt'] loop
   if k='time' or p ? k then
    if jsonb_typeof(p->k)<>'number' or (p->>k)::numeric<=0 or (p->>k)::numeric>9007199254740991 or trunc((p->>k)::numeric)<>(p->>k)::numeric then return false; end if;
   end if;
  end loop;
  if p ? 'voided' and jsonb_typeof(p->'voided')<>'boolean' then return false; end if;
 end if;
 return true;
exception when others then return false;
end $$;
create table public.study_notebook (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 id uuid not null,
 payload jsonb not null check(public.valid_question_payload(payload,true)),
 primary key(user_id,id),
 check(payload->>'id'=id::text)
);
create table public.question_drafts (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 payload jsonb not null check(public.valid_question_payload(payload,false))
);
alter table public.study_notebook enable row level security;
alter table public.question_drafts enable row level security;
revoke all on public.study_notebook, public.question_drafts from anon;
grant select,insert,update,delete on public.study_notebook, public.question_drafts to authenticated;
create policy own_notebook on public.study_notebook for all to authenticated
using (user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy own_question_draft on public.question_drafts for all to authenticated
using (user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
commit;
