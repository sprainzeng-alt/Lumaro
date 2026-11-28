import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('tutor quota is atomic, isolated by user and protected from client resets', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth,public to anon,authenticated;
      grant execute on function auth.uid() to anon,authenticated;`);
    await db.exec(await readFile(new URL('../supabase/migrations/0004_tutor_usage.sql', import.meta.url), 'utf8'));
    const a = '11111111-1111-4111-8111-111111111111', b = '22222222-2222-4222-8222-222222222222';
    await db.query('insert into auth.users values ($1),($2)', [a,b]);
    async function asUser(id: string) {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
      await db.exec('set role authenticated');
    }
    await asUser(a);
    const reservations = await Promise.all(Array.from({length: 40}, () => db.query<{ok:boolean}>('select public.reserve_tutor_usage() as ok')));
    assert.equal(reservations.filter(r => r.rows[0].ok).length, 30);
    await assert.rejects(db.exec('update public.tutor_daily_usage set calls=1'));
    await assert.rejects(db.exec('delete from public.tutor_daily_usage'));
    await asUser(b);
    assert.equal((await db.query('select * from public.tutor_daily_usage')).rows.length, 0);
    assert.equal((await db.query<{ok:boolean}>('select public.reserve_tutor_usage() as ok')).rows[0].ok, true);
    await db.exec('reset role; set role anon');
    await assert.rejects(db.query('select public.reserve_tutor_usage()'));
    await asUser('');
    await assert.rejects(db.query('select public.reserve_tutor_usage()'));
  } finally { await db.close(); }
});
