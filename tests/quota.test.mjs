import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';
import { pieceOf } from '../server/quota.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw', GEMINI_API_KEY: 'k' };
test('ten uses of the AI in five hours, then an hour of rest; pictures and voices of one work are not counted', async t => {
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'quota-')), 'q.sqlite')), real = globalThis.fetch; t.after(() => { globalThis.fetch = real });
  let good = true;
  globalThis.fetch = async () => good ? new Response('data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Жауап' }] }, finishReason: 'STOP' }] }) + '\n\n', { headers: { 'content-type': 'text/event-stream' } }) : Response.json({ error: { message: 'x' } }, { status: 400 });
  const call = async (method, route, body, cookie) => { const r = await api(new Request('http://localhost/api/' + route, { method, headers: cookie ? { cookie } : {}, body: body && JSON.stringify(body) }), env, db); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json().catch(() => ({}))) } };
  const a = (await call('POST', 'register', { name: 'Ұстаз', email: 'a@x.kz', password: 'good-pass-1' })).cookie, boss = (await call('POST', 'login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })).cookie;
  const chat = c => call('POST', 'chat', { messages: [{ role: 'user', text: 'Сәлем' }] }, c), left = async () => (await call('GET', 'ai-left', null, a)).left;
  assert.equal((await call('GET', 'ai-left')).status, 401); assert.equal(await left(), 10);
  assert.equal((await chat(a)).status, 200); assert.equal(await left(), 9);
  good = false; assert.notEqual((await chat(a)).status, 200); assert.equal(await left(), 9, 'a failure is not counted'); good = true;
  assert.equal((await call('POST', 'chat', { messages: [] }, a)).status, 400); assert.equal(await left(), 9, 'nor is an empty question');
  await call('POST', 'image', { topic: 'x', piece: true }, a); await call('POST', 'speech', { text: 'x' }, a); assert.equal(await left(), 9);
  const all = await Promise.all(Array.from({ length: 14 }, () => chat(a))); assert.equal(all.filter(x => x.status === 200).length, 9); assert.match(all.find(x => x.status === 429).error, /10 рет/);
  const now = await call('GET', 'ai-left', null, a); assert.equal(now.left, 0); assert.ok(now.minutes > 50 && now.minutes <= 60);
  for (let i = 0; i < 12; i++) assert.equal((await chat(boss)).status, 200);
  await db.run('UPDATE attempts SET until=1'); assert.equal((await chat(a)).status, 200);
});
test('only the pieces of a larger work have their own count', () => {
  assert.equal(pieceOf('/api/chat', { piece: true }), null); assert.equal(pieceOf('/api/image', {}), null); assert.equal(pieceOf('/api/song', { piece: true }), null);
  assert.equal(pieceOf('/api/make', { tool: 'year', quarter: 1 }), null); assert.equal(pieceOf('/api/make', { tool: 'year', quarter: 3 })[0], 'term');
});
