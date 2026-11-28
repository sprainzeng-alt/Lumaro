import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const db=new PGlite();
await db.exec(`
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth, public to anon,authenticated;
grant execute on function auth.uid() to anon,authenticated;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
alter table storage.objects enable row level security;
create function storage.foldername(text) returns text[] language sql immutable as $$ select string_to_array($1,'/') $$;
grant usage on schema storage to authenticated;
grant select,insert,update,delete on storage.objects to authenticated;
`);
await db.exec(await readFile(new URL('../supabase/migrations/0001_foundation.sql',import.meta.url),'utf8'));
await db.exec(await readFile(new URL('../supabase/migrations/0002_study_attempts.sql',import.meta.url),'utf8'));
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
await db.query('insert into auth.users(id) values ($1),($2)',[A,B]);
let checks=0;
async function asUser(id){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role authenticated');}
async function denied(sql,args=[]){let denied=false;try{await db.query(sql,args);}catch{denied=true;}assert.ok(denied,'Expected database to reject mutation');checks++;}
await asUser(A);
await db.query("insert into profiles(user_id,nickname,grade) values ($1,'甲','高一')",[A]);
await db.query("insert into materials(user_id,source_key,title,kind,page_count) values ($1,'private-a','A资料','textbook',1)",[A]);
await db.query("insert into material_chunks(user_id,source_key,page,text) values ($1,'private-a',1,'A正文')",[A]);
const {rows:[session]}=await db.query("insert into sessions(user_id) values($1) returning id",[A]);
await db.query("insert into storage.objects(bucket_id,name) values ('study-private',$1)",[A+'/question.png']);
await db.query("insert into study_attempts(id,topic,variant,selected,note,cause,assisted,time,due) values (gen_random_uuid(),'model',0,1,'尝试','',false,10,11)");
await asUser(B);
assert.equal((await db.query('select * from study_attempts')).rows.length,0);checks++;
await denied("insert into study_attempts(user_id,id,topic,variant,selected,note,cause,assisted,time,due) values ($1,gen_random_uuid(),'model',0,1,'冒充','',false,10,11)",[A]);
await db.query("insert into profiles(user_id,nickname,grade) values ($1,'乙','高一')",[B]);
for(const table of ['profiles','materials','material_chunks','sessions']){
 const result=await db.query('select * from '+table+' where user_id=$1',[A]);assert.equal(result.rows.length,0);checks++;
}
await denied("insert into profiles(user_id,nickname,grade) values ($1,'冒充','高一')",[A]);
await denied("insert into material_chunks(user_id,source_key,page,text) values($1,'private-a',2,'跨账号')",[B]);
await denied("insert into messages(user_id,session_id,role,content,request_id) values($1,$2,'user','跨账号',gen_random_uuid())",[B,session.id]);
await denied("insert into plan_tasks(user_id,title) values($1,'冒充任务')",[A]);
await denied("insert into storage.objects(bucket_id,name) values('study-private',$1)",[A+'/fake.png']);
assert.equal((await db.query('select * from storage.objects')).rows.length,0);checks++;
const upd=await db.query("update profiles set nickname='篡改' where user_id=$1 returning *",[A]);assert.equal(upd.rows.length,0);checks++;
await asUser(A);
await denied('update profiles set user_id=$1 where user_id=$2',[B,A]);
assert.equal((await db.query('select nickname from profiles')).rows[0].nickname,'甲');checks++;
await db.exec('reset role;set role anon');
for(const table of ['profiles','materials','material_chunks','sessions','messages','plan_tasks','study_attempts'])await denied('select * from '+table);
await db.exec('reset role');
assert.equal((await db.query("select public from storage.buckets where id='study-private'")).rows[0].public,false);checks++;
await db.close();
console.log('PASS: '+checks+' PostgreSQL RLS / ownership / storage-policy checks in isolated PGlite. Hosted Supabase integration still requires configuration.');
