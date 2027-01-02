import test from 'node:test';
import assert from 'node:assert/strict';
import { drawing } from '../shared/scene/index.js';
import { SUBJECTS } from '../shared/plan.js';
import { artOf, blankLesson, cleanPlan, MARKS, normalizeLesson, packPlan, planHtml, planIn, planText, renderLesson, stageEnds } from '../shared/lesson.js';
import { LESSON } from './lesson.fixture.mjs';

const o = { subject: 'Физика', grade: 7, topic: 'Заттың құрылысы', objective: '7.3.1.1 – заттың құрылымын сипаттау', lang: 'kk', minutes: 45, teacher: 'Ұстаз', date: '2027-01-15' };
const textOf = (l, x = {}) => planText(planIn(renderLesson(l, { ...o, ...x })));

test('ҚМЖ has every part of the owner’s model', () => {
  const s = textOf(normalizeLesson(LESSON)), all = planHtml(planIn(renderLesson(normalizeLesson(LESSON), o)));
  for (const x of ['Бекітемін', 'ҚЫСҚА МЕРЗІМДІ ЖОСПАР', 'Қысым', '15.01.2027', '7.3.1.1 – заттың құрылымын сипаттау', 'Заң және тәртіп', 'Сабақ басы 0–5 мин', 'Жаңа тақырып 5–14 мин', 'Джигсо 14–32 мин', 'Бекіту, рефлексия 32–45 мин', 'Өмірлік жағдаят', 'ChatGPT', 'Бағдаршам', 'Жауаптар кілті', 'Бағалау парағы', 'A: заттарды жіктейді']) assert.ok(s.includes(x), x);
  assert.match(all, /Қосымша 1\. Оқушының жұмыс парағы/); assert.ok(!all.split('class="pagecut"')[1].includes('үлкен'), 'no answers on the pupil’s sheet');
  assert.equal(Object.values(MARKS).reduce((a, b) => a + b), 10);
});
test('the minutes end with the lesson, in three languages and in the empty form', () => {
  for (const m of [35, 40, 45]) { const e = stageEnds(m); assert.equal(e.at(-1), m); assert.ok(e.every((x, i) => !i || x > e[i - 1])); assert.ok(textOf(blankLesson(), { minutes: m }).includes(`–${m} мин`)) }
  assert.match(textOf(normalizeLesson(LESSON), { lang: 'ru' }), /КРАТКОСРОЧНЫЙ ПЛАН[\s\S]*Лист оценивания/); assert.match(textOf(normalizeLesson(LESSON), { lang: 'en' }), /Assessment sheet/);
  for (const lang of ['kk', 'ru', 'en']) assert.ok(!/undefined|null|NaN/.test(renderLesson(normalizeLesson(LESSON), { ...o, lang })));
});
test('an unfinished plan is refused', () => {
  for (const k of ['aims', 'hook', 'terms', 'table', 'tasks', 'quiz', 'life', 'home']) assert.throws(() => normalizeLesson({ ...LESSON, [k]: undefined }), k);
  assert.throws(() => normalizeLesson(null)); assert.equal(normalizeLesson({ ...LESSON, value: 'x' }).value, 'make');
});
test('a plan from the library cannot bring code, an old one stays Markdown', () => {
  const bad = [{ k: 'p', runs: [{ t: '<img src=x onerror=alert(1)>', c: '"><script>' }], h: 9 }, { k: 'img', id: '"><script>' }, { k: 'table', kind: 'x" onload="', widths: [1], rows: [[[]]] }, { k: 'table', kind: 'info', widths: ['1"', 5], rows: [[{ span: '9"', blocks: [] }]] }, { k: 'boo' }, null];
  assert.ok(!/<script|<img|onload=/.test(planHtml(cleanPlan(bad), { edit: true }))); assert.equal(planIn('# ҚМЖ'), null); assert.equal(planIn('{"plan":1,"blocks":'), null);
  const plan = planIn(renderLesson(normalizeLesson(LESSON), o)); assert.deepEqual(planIn(packPlan(plan)), plan);
});
test('the picture has its place in the plan, and the whole topic goes with it', () => {
  const long = 'Тақырып '.repeat(40).trim(), plan = planIn(renderLesson(normalizeLesson(LESSON), { ...o, topic: long })), art = artOf(plan);
  assert.equal(art.topic, long); assert.deepEqual(art.heads, LESSON.table.heads); assert.ok(planText(plan).includes(long)); assert.match(planHtml(plan), /<div class="t-art"[^>]*><\/div>/);
  art.id = 'abc-1'; assert.match(planHtml(planIn(packPlan(plan))), /<img src="abc-1"/); assert.equal(artOf(planIn(renderLesson(blankLesson(), o))), null);
});
test('our own drawings answer to the words of a topic', () => {
  assert.match(drawing(13, ['Қатты денелердің, сұйықтардың және газдардың молекулалық құрылымы']), /^</); assert.equal(drawing(13, ['ааа']), '');
  assert.equal(SUBJECTS[13], 'Физика');
});
