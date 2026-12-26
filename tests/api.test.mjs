import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';
import { blankAssessment, blankLesson, gradeScale, maxPoints, normalizeAssessment, normalizeGame, normalizeLesson, renderAssessment, renderLesson } from '../shared/docs.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw' };
async function setup() {
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'elainplair-')), 'test.sqlite'));
  const call = async (method, route, body, cookie, headers = {}) => {
    const r = await api(new Request('http://localhost/api/' + route, { method, headers: { ...(cookie && { cookie }), ...headers }, body: body && JSON.stringify(body) }), env, db);
    return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json().catch(() => ({}))) };
  };
  const login = async (email, password) => (await call('POST', 'login', { email, password })).cookie;
  return { db, call, login };
}

test('full account flow: request → administrator creates → teacher signs in', async () => {
  const { call, login } = await setup();
  assert.equal((await call('POST', 'users', { name: 'X', email: 'x@x.kz', password: '12345678' })).status, 401);
  assert.equal((await call('POST', 'requests', { name: 'Айгүл', email: 'a@x.kz', phone: '1' })).status, 400);
  assert.equal((await call('POST', 'requests', { name: 'Айгүл', email: 'a@x.kz', phone: '+7 700 000 00 00' })).status, 200);
  assert.equal((await call('POST', 'login', { email: env.ADMIN_EMAIL, password: 'wrong' })).status, 401);
  const admin = await login('BOSS@school.test', env.ADMIN_PASSWORD);
  assert.ok(admin);
  const { requests } = await call('GET', 'requests', null, admin);
  assert.equal(requests.length, 1);
  assert.equal((await call('POST', 'users', { name: 'Айгүл', email: 'a@x.kz', password: 'short' }, admin)).status, 400);
  assert.equal((await call('POST', 'users', { name: 'Айгүл', email: 'a@x.kz', password: 'good-pass-1', requestId: requests[0].id, role: 'admin' }, admin)).status, 200);
  assert.equal((await call('GET', 'requests', null, admin)).requests[0].status, 'approved');
  const teacher = await login('a@x.kz', 'good-pass-1');
  assert.equal((await call('GET', 'me', null, teacher)).user.role, 'teacher');
  for (const [m, p] of [['GET', 'users'], ['POST', 'users'], ['DELETE', 'users'], ['GET', 'requests'], ['GET', 'stats'], ['POST', 'moderate']])
    assert.equal((await call(m, p, m === 'GET' ? null : {}, teacher)).status, 403, m + p);
  const { users } = await call('GET', 'users', null, admin);
  assert.ok(!('password' in users[0]));
  await call('PATCH', 'users', { id: users.find(u => u.role === 'teacher').id, name: 'Айгүл', email: 'a@x.kz', password: 'other-pass-1' }, admin);
  assert.equal((await call('GET', 'me', null, teacher)).user, null);
});

test('materials stay private until approved and cannot be edited by others', async () => {
  const { call, login } = await setup();
  const admin = await login(env.ADMIN_EMAIL, env.ADMIN_PASSWORD);
  for (const x of ['a', 'b']) await call('POST', 'users', { name: x, email: x + '@x.kz', password: 'good-pass-1' }, admin);
  const a = await login('a@x.kz', 'good-pass-1'), b = await login('b@x.kz', 'good-pass-1');
  const { id, published } = await call('POST', 'materials', { title: 'T', content: 'C', grade: 5, subject: 'Физика', kind: 'ҚМЖ', published: true }, a);
  assert.equal(published, 2);
  assert.equal((await call('GET', 'material?id=' + id, null, b)).status, 404);
  assert.equal((await call('POST', 'materials', { id, title: 'hack', content: 'x' }, b)).status, 403);
  assert.equal((await call('DELETE', 'materials', { id }, b)).status, 404);
  assert.equal((await call('GET', 'play?id=' + id)).status, 404);
  await call('POST', 'moderate', { id, approve: true }, admin);
  assert.equal((await call('GET', 'material?id=' + id, null, b)).material.title, 'T');
  assert.equal((await call('GET', 'materials?scope=library', null, b)).materials.length, 1);
  const g = await call('POST', 'materials', { title: 'G', content: '{}', kind: 'Ойын жинағы' }, a);
  assert.equal((await call('GET', 'play?id=' + g.id)).game.title, 'G');
});

test('login limit, foreign origin and photo type checks', async () => {
  const { call, login } = await setup();
  assert.equal((await call('POST', 'login', {}, null, { origin: 'https://evil.test' })).status, 403);
  const admin = await login(env.ADMIN_EMAIL, env.ADMIN_PASSWORD);
  assert.equal((await call('POST', 'photos', { data: 'data:image/svg+xml;base64,AAAA' }, admin)).status, 400);
  const { id } = await call('POST', 'photos', { data: 'data:image/png;base64,AAAA', name: 'a' }, admin);
  assert.ok(id);
  assert.equal((await call('GET', 'photo?id=' + id)).status, 401);
  let last;
  for (let i = 0; i < 11; i++) last = await call('POST', 'login', { email: 'q@q.kz', password: 'x' });
  assert.equal(last.status, 429);
});

test('ҚМЖ follows the №130 form and the minutes always add up', () => {
  for (const total of [35, 40, 45]) {
    const p = normalizeLesson({ stages: [3, 50, 4, 9].map(minutes => ({ name: 'к', minutes, teacher: 'a|b\nc', student: 's' })) }, total);
    assert.equal(p.stages.reduce((a, s) => a + s.minutes, 0), total);
  }
  const md = renderLesson(blankLesson(40), { subject: 'Физика', grade: 7, topic: 'Күш', lang: 'kk' });
  for (const x of ['Қысқа мерзімді (сабақ) жоспар', 'Бөлім', 'Педагогтің Т.А.Ә.', 'Күні', 'Сынып', 'Қатысушылар саны', 'Қатыспағандар саны', 'Сабақтың тақырыбы', 'оқыту мақсаттары', 'Сабақтың мақсаты', '| Сабақтың кезеңі / уақыт | Педагогтің әрекеті | Оқушының әрекеті | Бағалау | Ресурстар |']) assert.ok(md.includes(x), x);
});

test('БЖБ/ТЖБ points match the maximum and the grade scale', () => {
  const raw = { tasks: [1, 2, 3].map(() => ({ text: 't', answer: 'a', descriptors: [{ text: 'd', points: 9 }, { text: 'e', points: 1 }] })) };
  for (const max of [7, 20, 25, 30]) assert.equal(normalizeAssessment(raw, max).tasks.reduce((a, t) => a + t.points, 0), max);
  assert.deepEqual(gradeScale(20).map(g => [g.from, g.to]), [[0, 7], [8, 12], [13, 16], [17, 20]]);
  const md = renderAssessment(blankAssessment(25), { kind: 'ТЖБ', subject: 'Химия', grade: 8, topic: 'Су', points: 25, lang: 'kk' });
  for (const x of ['Дескриптор', 'Жауап кілті', 'Балл қою кестесі', 'Бағалау критерийі']) assert.ok(md.includes(x), x);
});

test('broken AI game data is rejected', () => {
  assert.throws(() => normalizeGame({ questions: [{ q: 'a', options: ['1', '1', '2', '3'], answer: 0 }], pairs: [] }));
});
test('ТЖБ takes any maximum from 20 to 30 and ҚМЖ always has a homework row', () => {
  for (const n of [20, 23, 30]) assert.equal(maxPoints('ТЖБ', n), n); for (const n of [19, 31, 'x']) assert.equal(maxPoints('ТЖБ', n), 25); assert.equal(maxPoints('БЖБ', 25), 10);
  const st = (name, minutes) => ({ name, minutes, teacher: 'т', student: 'о' }), three = [st('Сабақтың басы', 5), st('Сабақтың ортасы', 35), st('Сабақтың соңы. Үй тапсырмасын тексеру', 5)];
  const a = normalizeLesson({ stages: three, home: '12-есеп' }, 45), last = a.stages.at(-1); assert.equal(last.name, 'Үй тапсырмасы'); assert.equal(last.teacher, '12-есеп'); assert.equal(a.stages.reduce((n, x) => n + x.minutes, 0), 45);
  assert.equal(normalizeLesson({ stages: [...three, st('Үй тапсырмасы', 2)] }, 45).stages.length, 4); assert.equal(normalizeLesson({ stages: three }, 40, 'ru').stages.at(-1).name, 'Домашнее задание');
  assert.match(renderLesson(blankLesson(45), { subject: 'Физика', grade: 7, topic: 'Күш', lang: 'kk' }), /Үй тапсырмасы<br>\d мин/);
});

test('only the main administrator gives and takes the administrator role', async () => {
  const { call, login } = await setup(), boss = await login(env.ADMIN_EMAIL, env.ADMIN_PASSWORD), ids = {};
  for (const x of ['a', 'b', 'c']) ids[x] = (await call('POST', 'users', { name: x, email: x + '@x.kz', password: 'good-pass-1' }, boss)).id;
  const a = await login('a@x.kz', 'good-pass-1'), root = (await call('GET', 'users', null, boss)).root, role = async (x, admin, who) => (await call('POST', 'role', { id: x, admin }, who)).status;
  assert.equal(await role(ids.a, true, a), 403); assert.equal(await role(ids.a, true), 401); assert.equal(await role('nobody', true, boss), 404);
  assert.equal(await role(ids.a, true, boss), 200); assert.equal(await role(ids.b, true, boss), 200);
  assert.equal((await call('GET', 'me', null, a)).user.role, 'admin'); assert.equal((await call('GET', 'users', null, a)).status, 200);
  assert.equal(await role(ids.c, true, a), 403); assert.equal(await role(root, false, a), 403); assert.equal(await role(root, false, boss), 400);
  for (const id of [root, ids.b]) { assert.equal((await call('PATCH', 'users', { id, name: 'z', email: 'z@x.kz', password: 'stolen-pass-1' }, a)).status, 403); assert.equal((await call('DELETE', 'users', { id }, a)).status, 403) }
  assert.equal((await call('PATCH', 'users', { id: ids.c, name: 'c2', email: 'c@x.kz' }, a)).status, 200);
  assert.equal(await role(ids.a, false, boss), 200); assert.equal((await call('GET', 'users', null, a)).status, 403);
});

test('a teacher keeps up to four subjects at once', async () => {
  const { call, login } = await setup(), of = async c => (await call('GET', 'me', null, c)).user.subject, reg = b => call('POST', 'register', { name: 'A', password: 'good-pass-1', ...b });
  const { cookie } = await reg({ email: 'a@x.kz', subject: 'Физика, Химия,Биология , Физика' }); assert.equal(await of(cookie), 'Физика, Химия, Биология');
  const save = subject => call('POST', 'profile', { name: 'A', subject }, cookie);
  await save('Физика, Химия, Биология, География, Алгебра'); assert.equal(await of(cookie), 'Физика, Химия, Биология, География');
  await save('Алгебра'); assert.equal(await of(cookie), 'Алгебра'); await save(''); assert.equal(await of(cookie), '');
  const boss = await login(env.ADMIN_EMAIL, env.ADMIN_PASSWORD); await call('POST', 'users', { name: 'B', email: 'b@x.kz', password: 'good-pass-1', subject: 'Алгебра, Геометрия' }, boss);
  assert.equal((await call('GET', 'users', null, boss)).users.find(u => u.email === 'b@x.kz').subject, 'Алгебра, Геометрия');
});

test('anybody opens an account, always a plain teacher, never on a taken address', async () => {
  const { call } = await setup(), reg = b => call('POST', 'register', { name: 'x', password: 'good-pass-1', ...b });
  const a = await reg({ email: 'A@x.kz', role: 'admin' }); assert.equal(a.status, 200);
  const { user } = await call('GET', 'me', null, a.cookie); assert.deepEqual([user.email, user.role], ['a@x.kz', 'teacher']);
  assert.equal((await call('GET', 'users', null, a.cookie)).status, 403); assert.equal((await call('POST', 'login', { email: 'a@x.kz', password: 'good-pass-1' })).status, 200);
  assert.equal((await reg({ email: 'a@x.kz' })).status, 409); assert.equal((await reg({ email: 'BOSS@school.test' })).status, 409, 'the administrator has not signed in yet');
  for (const b of [{ email: 'nope' }, { email: 'c@x.kz', password: 'short' }, { email: 'c@x.kz', name: ' ' }]) assert.equal((await reg(b)).status, 400);
  assert.equal((await call('POST', 'login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })).status, 200);
  assert.deepEqual((await Promise.all([1, 2].map(() => reg({ email: 'twin@x.kz' })))).map(r => r.status).sort(), [200, 409]);
  let last; for (let i = 0; i < 40; i++) last = (await reg({ email: 'n' + i + '@x.kz' })).status; assert.equal(last, 429);
});
