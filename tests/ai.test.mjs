import test from 'node:test';
import assert from 'node:assert/strict';
import { chat, drawLesson, generateImage, generateMaterial } from '../server/ai.js';
import { planIn, planText } from '../shared/lesson.js';
import { LESSON } from './lesson.fixture.mjs';

const env = { GEMINI_API_KEY: 'test' };
const gemini = parts => Response.json({ candidates: [{ finishReason: 'STOP', content: { parts } }] });
function stub(...replies) { const seen = []; globalThis.fetch = async (url, o) => { seen.push({ url, body: JSON.parse(o.body) }); return replies[Math.min(seen.length, replies.length) - 1]() }; return seen }
const base = { topic: 'Күш', subject: 'Физика', grade: 7, language: 'kk' };

test('ҚМЖ from AI is put into the form of the owner, an unfinished answer is asked for again', async () => {
  const seen = stub(() => gemini([{ text: '{"aims":["a"]}' }]), () => gemini([{ text: '```json\n' + JSON.stringify(LESSON) + '\n```' }]));
  const { content } = await generateMaterial(env, { ...base, kind: 'ҚМЖ', minutes: 40 }), text = planText(planIn(content));
  assert.equal(seen.length, 2); assert.match(text, /Бекіту, рефлексия 29–40 мин/); assert.match(text, /A\. Топтастыр|Топтастыр: мұз/);
});
test('БЖБ: a malformed answer is retried, primary grades are refused', async () => {
  const good = { tasks: [1, 2, 3].map(() => ({ text: 't', answer: 'a', criterion: 'c', descriptors: [{ text: 'd', points: 1 }, { text: 'e', points: 1 }] })) };
  const seen = stub(() => gemini([{ text: '{"tasks":[]}' }]), () => gemini([{ text: JSON.stringify(good) }]));
  const { content } = await generateMaterial(env, { ...base, kind: 'БЖБ', points: 15 });
  assert.equal(seen.length, 2);
  assert.ok(content.includes('| Ең жоғары балл | 15 |'));
  await assert.rejects(generateMaterial(env, { ...base, kind: 'ТЖБ', grade: 3 }), e => e.status === 400);
});
test('games, chat, pictures and provider errors', async () => {
  const q = { q: 'q', options: ['1', '2', '3', '4'], answer: 2 };
  stub(() => gemini([{ text: JSON.stringify({ questions: Array(6).fill(q), pairs: 'абвг'.split('').map(x => [x, x + '1']) }) }]));
  assert.equal((await generateMaterial(env, { ...base, kind: 'Ойын жинағы', count: 6 })).game.pairs.length, 4);
  stub(() => gemini([{ text: 'сәлем' }]));
  assert.equal((await chat(env, [{ role: 'user', text: 'x' }], '')).text, 'сәлем');
  stub(() => gemini([{ inlineData: { mimeType: 'image/png', data: 'AAAA' } }]));
  assert.match((await generateImage(env, { prompt: 'x', style: 'photo' })).image, /^data:image\/png;base64,/);
  stub(() => Response.json({}, { status: 429 }));
  await assert.rejects(chat(env, [{ role: 'user', text: 'x' }], ''), e => e.status === 429);
  await assert.rejects(chat({}, [], ''), e => e.status === 503);
});
test('an empty OpenAI balance is not reported as a temporary limit', async () => {
  const gpt = { OPENAI_API_KEY: 'test' }, ask = () => chat(gpt, [{ role: 'user', text: 'x' }], '');
  stub(() => Response.json({ error: { code: 'insufficient_quota', type: 'insufficient_quota' } }, { status: 429 }));
  await assert.rejects(ask(), e => e.status === 402 && /балансы бос/.test(e.message));
  await assert.rejects(generateImage(gpt, { prompt: 'x', style: 'photo' }), e => e.status === 402);
  stub(() => Response.json({ error: { code: 'rate_limit_exceeded' } }, { status: 429 }));
  await assert.rejects(ask(), e => e.status === 429);
});
test('games follow the learning objective, lesson goal, level and lesson text', async () => {
  const seen = stub(() => gemini([{ text: JSON.stringify({ questions: Array(6).fill({ q: 'q', options: ['1', '2', '3', '4'], answer: 2 }), pairs: 'абвг'.split('').map(x => [x, x + '1']) }) }]));
  await generateMaterial(env, { ...base, kind: 'Ойын жинағы', count: 6, objective: '7.2.1.1 күшті есептейді', goal: 'Гук заңын қолданады', level: 'hard', source: 'F = kx', quarter: '2' });
  const p = seen[0].body.contents[0].parts[0].text;
  for (const x of ['7.2.1.1 күшті есептейді', 'Сабақ мақсаты: Гук заңын қолданады', 'F = kx', 'Қиындығы күрделі', 'Тоқсан: 2', 'мақсаттың ешқайсысы сұрақсыз қалмасын']) assert.ok(p.includes(x), x);
});
test('the picture of a lesson: a frame for every part of the topic, names written by the site', async () => {
  const fig = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g"/></defs><rect fill="url(#g)"/><circle/><path d="M0 0"/><script>alert(1)</script></svg>';
  const seen = stub(() => gemini([{ text: fig }]), () => gemini([{ text: '```' + fig.repeat(3) + '```' }])), heads = ['Қатты', 'Сұйық', 'Газ <b>'];
  const { image } = await drawLesson(env, { topic: 'Қатты денелердің, сұйықтардың және газдардың құрылымы', subject: 'Физика', grade: 7, heads, scenes: ['a', 'b', 'c'] }), svg = Buffer.from(image.split(',')[1], 'base64').toString();
  assert.equal(seen.length, 2); assert.match(seen[0].body.contents[0].parts[0].text, /Қатты денелердің, сұйықтардың және газдардың құрылымы/);
  assert.ok(svg.includes('>Қатты</text>') && svg.includes('Газ &lt;b&gt;') && svg.includes('url(#p2g)') && svg.includes('id="p2g"')); assert.ok(!svg.includes('script'));
});
