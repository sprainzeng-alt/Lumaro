import test from 'node:test';
import assert from 'node:assert/strict';
import { handleTutor, type TutorDependencies } from '../src/lib/tutor-handler.ts';
const input = { mode: '提示', question: '求函数定义域', work: '', scope: '', images: [] };
function request(body = JSON.stringify(input), origin = 'https://learn.example') {
  return new Request(origin + '/api/tutor', { method: 'POST', headers: { origin, host: new URL(origin).host }, body });
}
function dependencies(overrides: Partial<TutorDependencies> = {}): TutorDependencies {
  return { development: false, cloud: true, config: { key: 'test-key', model: 'test-model', endpoint: 'https://model.example/chat/completions' },
    authenticate: async () => true, reserve: async () => true,
    fetch: async () => Response.json({ choices: [{ message: { content: '先查看分母。' } }] }), ...overrides };
}
test('production requires login, trusted origin and configured cloud', async () => {
  const noCall = async () => { throw new Error('must not be called'); };
  assert.equal((await handleTutor(request(), dependencies({ authenticate: async () => false, reserve: noCall, fetch: noCall }))).status, 401);
  assert.equal((await handleTutor(request(), dependencies({ cloud: false, fetch: noCall }))).status, 403);
  const req = request(); req.headers.set('origin', 'https://evil.example');
  assert.equal((await handleTutor(req, dependencies({ authenticate: noCall }))).status, 403);
});
test('local development accepts only loopback without cloud', async () => {
  const deps = dependencies({ cloud: false, development: true });
  assert.equal((await handleTutor(request(), deps)).status, 403);
  assert.equal((await handleTutor(request(JSON.stringify(input), 'http://127.0.0.1:3000'), deps)).status, 200);
});
test('valid request sends model payload server-side and returns only reply', async () => {
  let reservations = 0;
  const response = await handleTutor(request(), dependencies({ reserve: async () => { reservations++; return true; }, fetch: async (_url, init) => {
    assert.equal((init?.headers as Record<string,string>).Authorization, 'Bearer test-key');
    assert.equal(JSON.parse(init?.body as string).model, 'test-model');
    assert.equal(init?.redirect, 'error');
    return Response.json({ choices: [{ message: { content: '先查看分母。' } }] });
  } }));
  assert.equal(reservations, 1);
  assert.deepEqual(await response.json(), { reply: '先查看分母。' });
  assert.equal(response.headers.get('cache-control'), 'no-store');
});
test('bad input does not consume quota; body is bounded even without content-length', async () => {
  const deps = dependencies({ reserve: async () => { throw new Error('unexpected reservation'); } });
  assert.equal((await handleTutor(request('{'), deps)).status, 400);
  assert.equal((await handleTutor(request(JSON.stringify({ ...input, question: '' })), deps)).status, 400);
  assert.equal((await handleTutor(request('x'.repeat(8500001)), deps)).status, 413);
});
test('quota exhaustion and unavailable database never invoke model', async () => {
  const fetch = async () => { throw new Error('unexpected model call'); };
  assert.equal((await handleTutor(request(), dependencies({ reserve: async () => false, fetch }))).status, 429);
  assert.equal((await handleTutor(request(), dependencies({ reserve: async () => { throw new Error(); }, fetch }))).status, 503);
});
test('upstream errors and malformed replies are sanitized', async () => {
  for (const fetch of [async () => new Response('provider-secret', {status: 401}), async () => Response.json({choices: []}), async () => { throw new DOMException('provider-secret', 'TimeoutError'); }]) {
    const result = await handleTutor(request(), dependencies({ fetch }));
    assert.equal(result.status, 502);
    assert.ok(!(await result.text()).includes('provider-secret'));
  }
});
test('missing model configuration returns unavailable', async () => {
  assert.equal((await handleTutor(request(), dependencies({ config: {} }))).status, 503);
  assert.equal((await handleTutor(request(), dependencies({ config: { key: 'x', model: 'x', endpoint: 'http://model.example' } }))).status, 503);
});
