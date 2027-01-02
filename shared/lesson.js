// ҚМЖ in the form of the owner's own model: details, four stages of the lesson, key, marks, the pupil's sheet.
// The AI gives only the content; the form, the minutes, the marks and the sayings are put together here.
// A plan is a list of blocks. It is kept as JSON; plans saved earlier are Markdown and stay as they were.
import { lessonMinutes } from './docs.js';

const str = (v, n = 1500) => String(v ?? '').replace(/\r/g, '').replace(/\*\*/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, n), list = v => Array.isArray(v) ? v : [], bare = s => s.replace(/[.;]+$/, '');

const T = {
  kk: {
    ok: 'Бекітемін: _______________________', deputy: 'Оқу ісі жөніндегі орынбасары', title: 'ҚЫСҚА МЕРЗІМДІ ЖОСПАР', subject: 'Пәні:', section: 'Бөлім:', teacher: 'Педагогтің тегі, аты, әкесінің аты:', date: 'Күні:', grade: 'Сынып: ', present: 'Қатысушылар саны:', absent: 'Қатыспағандар саны:', topic: 'Сабақтың тақырыбы:', objectives: 'Оқу бағдарламасына сәйкес оқу мақсаттары:', unset: '[оқу бағдарламасынан кодымен жазыңыз]', aims: 'Сабақтың мақсаты:', values: 'Құндылықтарға баулу:', program: '«Адал азамат» бағдарламасы: ',
    course: 'Сабақтың барысы', cols: ['Кезең / уақыт', 'Педагогтің әрекеті', 'Оқушының әрекеті', 'Бағалау', 'Ресурстар'], stages: ['Сабақ басы', 'Жаңа тақырып', 'Джигсо', 'Бекіту, рефлексия'], min: 'мин',
    start: 'Ұйымдастыру. ', split: n => `Сынып ${n} «сарапшылар» тобына бөлінеді: `, form: 'Жұмыс түрі: топтық (джигсо) және жеке.', hook: 'Проблемалық сұрақ: ', theory: 'Негізгі ұғымдар: ', book: 'Оқулықпен жұмыс. ', show: 'Мысал не тәжірибе: ',
    first: m => `1-кезең (${m} мин). `, study: 'Әр сарапшы тобы өз бөлігін зерттейді: ', second: m => `2-кезең (${m} мин). `, mix: 'Жаңа аралас топтарда әр сарапшы өз бөлігін түсіндіреді, кесте толтырылады.', own: 'Жеке A. ', levels: ['[қолдану]', '[талдау]', '[жинақтау]', '[түсіну]', '[білу, түсіну]', '[бағалау]'],
    quiz: 'Жылдам тест ', life: 'Өмірлік жағдаят. ', ai: 'ЖИ-мен жұмыс (3 мин): ', write: ['мұғалім тақтада ChatGPT не Gemini-ге жазады: ', 'ChatGPT не Gemini-ге жазамыз: '], check: 'Оқушылар жауапты оқулықпен салыстырып, дұрысын тексереді.', home: 'Үй тапсырмасы: ', reflect: 'Рефлексия «Бағдаршам».',
    does: [['Болжам айтады.'], ['Ұғымдарды жазады.', 'Мысалды талқылайды.'], ['Сарапшы топта зерттейді.', 'Аралас топта түсіндіреді.', 'Жеке тапсырманы орындайды.'], ['Тестке жауап береді.', 'Жағдаятты шешеді.', 'Өзін бағалайды.']],
    thumb: ['ҚБ: ', '«Бас бармақ».'], oral: ['Ауызша', ' балл'], marks: ['Түсіндіру', 'Кесте', 'Тест', 'Жағдаят'], total: 'Барлығы: ', textbook: 'Оқулық: ', cards: 'Джигсо карточкалары', add: 'Қосымша 1',
    key: 'Жауаптар кілті (мұғалімге)', sheet: 'Бағалау парағы', mcols: ['№', 'Критерий', 'Балл', 'Менің балым'], crit: ['Сарапшы ретінде өз бөлігін түсіндіреді', 'Салыстыру кестесін толтырады', 'Тест', 'Өмірлік жағдаят', 'Топта белсенді жұмыс'], bonus: '(бонус)', all: 'Барлығы ', scale: '(шкала: 90–100% – «өте жақсы», 70–89% – «жақсы», 50–69% – «қанағаттанарлық»)',
    work: 'Қосымша 1. Оқушының жұмыс парағы', name: 'Аты-жөні: ________________________________   Сынып: ______   Күні: ____________', table: '1. Салыстыру кестесі.', self: 'Өзімді бағалаймын: ', faces: '☐ бәрін түсіндім   ☐ сұрағым бар   ☐ көмек керек',
    value: { land: ['Тәуелсіздік және отаншылдық', '«Отан – елдің анасы, ел – ердің анасы»'], unity: ['Бірлік және ынтымақ', '«Бірлік болмай, тірлік болмас»'], law: ['Заң және тәртіп', '«Тәртіпке бас иген құл болмайды, тәртіпсіз ел болмайды» – Бауыржан Момышұлы'], work: ['Еңбекқорлық және кәсіби біліктілік', '«Еңбек түбі – береке»'], make: ['Жасампаздық және жаңашылдық', '«Білекті бірді жығады, білімді мыңды жығады»'] },
  },
  ru: {
    ok: 'Утверждаю: _______________________', deputy: 'Заместитель директора по учебной работе', title: 'КРАТКОСРОЧНЫЙ ПЛАН', subject: 'Предмет:', section: 'Раздел:', teacher: 'Фамилия, имя, отчество педагога:', date: 'Дата:', grade: 'Класс: ', present: 'Количество присутствующих:', absent: 'Количество отсутствующих:', topic: 'Тема урока:', objectives: 'Цели обучения в соответствии с учебной программой:', unset: '[впишите из учебной программы вместе с кодом]', aims: 'Цель урока:', values: 'Привитие ценностей:', program: 'Программа «Адал азамат»: ',
    course: 'Ход урока', cols: ['Этап / время', 'Действия педагога', 'Действия ученика', 'Оценивание', 'Ресурсы'], stages: ['Начало урока', 'Новая тема', 'Джигсо', 'Закрепление, рефлексия'], min: 'мин',
    start: 'Организация. ', split: n => `Класс делится на группы «экспертов» (${n}): `, form: 'Форма работы: групповая (джигсо) и индивидуальная.', hook: 'Проблемный вопрос: ', theory: 'Основные понятия: ', book: 'Работа с учебником. ', show: 'Пример или опыт: ',
    first: m => `1-й этап (${m} мин). `, study: 'Каждая группа экспертов изучает свою часть: ', second: m => `2-й этап (${m} мин). `, mix: 'В новых смешанных группах каждый эксперт объясняет свою часть, группа заполняет таблицу.', own: 'Индивидуально A. ', levels: ['[применение]', '[анализ]', '[синтез]', '[понимание]', '[знание, понимание]', '[оценка]'],
    quiz: 'Быстрый тест ', life: 'Жизненная ситуация. ', ai: 'Работа с ИИ (3 мин): ', write: ['учитель на доске пишет в ChatGPT или Gemini: ', 'пишем в ChatGPT или Gemini: '], check: 'Ученики сверяют ответ с учебником и проверяют его.', home: 'Домашнее задание: ', reflect: 'Рефлексия «Светофор».',
    does: [['Высказывает предположение.'], ['Записывает понятия.', 'Обсуждает пример.'], ['Изучает в группе экспертов.', 'Объясняет в смешанной группе.', 'Выполняет задание самостоятельно.'], ['Отвечает на тест.', 'Решает ситуацию.', 'Оценивает себя.']],
    thumb: ['ФО: ', '«Большой палец».'], oral: ['Устно', ' балл'], marks: ['Объяснение', 'Таблица', 'Тест', 'Ситуация'], total: 'Всего: ', textbook: 'Учебник: ', cards: 'Карточки джигсо', add: 'Приложение 1',
    key: 'Ключ ответов (для учителя)', sheet: 'Лист оценивания', mcols: ['№', 'Критерий', 'Балл', 'Мой балл'], crit: ['Как эксперт объясняет свою часть', 'Заполняет таблицу сравнения', 'Тест', 'Жизненная ситуация', 'Активная работа в группе'], bonus: '(бонус)', all: 'Всего ', scale: '(шкала: 90–100% – «отлично», 70–89% – «хорошо», 50–69% – «удовлетворительно»)',
    work: 'Приложение 1. Рабочий лист ученика', name: 'Ф. И.: ________________________________   Класс: ______   Дата: ____________', table: '1. Таблица сравнения.', self: 'Оцениваю себя: ', faces: '☐ всё понятно   ☐ есть вопрос   ☐ нужна помощь',
    value: { land: ['Независимость и патриотизм', '«Родина – мать народа, народ – мать героя»'], unity: ['Единство и солидарность', '«Без единства нет жизни»'], law: ['Закон и порядок', '«Кто подчиняется порядку, не раб; без порядка нет страны» – Бауыржан Момышулы'], work: ['Трудолюбие и профессиональная компетентность', '«В труде – достаток»'], make: ['Созидание и новаторство', '«Сильный победит одного, знающий – тысячу»'] },
  },
  en: {
    ok: 'Approved: _______________________', deputy: 'Deputy head for academic affairs', title: 'SHORT-TERM LESSON PLAN', subject: 'Subject:', section: 'Unit:', teacher: 'Teacher’s full name:', date: 'Date:', grade: 'Grade: ', present: 'Number present:', absent: 'Number absent:', topic: 'Lesson title:', objectives: 'Learning objectives according to the curriculum:', unset: '[add from the curriculum with the code]', aims: 'Lesson objectives:', values: 'Values:', program: '“Adal Azamat” programme: ',
    course: 'Course of the lesson', cols: ['Stage / time', 'Teacher’s actions', 'Students’ actions', 'Assessment', 'Resources'], stages: ['Beginning', 'New topic', 'Jigsaw', 'Review and reflection'], min: 'min',
    start: 'Getting started. ', split: n => `The class splits into ${n} groups of “experts”: `, form: 'Mode of work: group (jigsaw) and individual.', hook: 'Problem question: ', theory: 'Key ideas: ', book: 'Work with the textbook. ', show: 'Example or experiment: ',
    first: m => `Stage 1 (${m} min). `, study: 'Every expert group studies its own part: ', second: m => `Stage 2 (${m} min). `, mix: 'In new mixed groups every expert explains their part and the table is filled in.', own: 'Individual A. ', levels: ['[application]', '[analysis]', '[synthesis]', '[understanding]', '[knowledge, understanding]', '[evaluation]'],
    quiz: 'Quick test ', life: 'Real-life situation. ', ai: 'Work with AI (3 min): ', write: ['the teacher types into ChatGPT or Gemini on the board: ', 'we type into ChatGPT or Gemini: '], check: 'Students compare the answer with the textbook and check it.', home: 'Homework: ', reflect: '“Traffic light” reflection.',
    does: [['Makes a guess.'], ['Writes down the ideas.', 'Discusses the example.'], ['Studies in the expert group.', 'Explains in the mixed group.', 'Does the task alone.'], ['Answers the test.', 'Solves the situation.', 'Assesses own work.']],
    thumb: ['FA: ', '“Thumbs up”.'], oral: ['Oral answer', ' point'], marks: ['Explaining', 'Table', 'Test', 'Situation'], total: 'Total: ', textbook: 'Textbook: ', cards: 'Jigsaw cards', add: 'Appendix 1',
    key: 'Answer key (for the teacher)', sheet: 'Assessment sheet', mcols: ['№', 'Criterion', 'Points', 'My points'], crit: ['Explains own part as an expert', 'Fills in the comparison table', 'Test', 'Real-life situation', 'Active work in the group'], bonus: '(bonus)', all: 'Total ', scale: '(scale: 90–100% – “excellent”, 70–89% – “good”, 50–69% – “satisfactory”)',
    work: 'Appendix 1. Student’s worksheet', name: 'Name: ________________________________   Grade: ______   Date: ____________', table: '1. Comparison table.', self: 'I assess myself: ', faces: '☐ I understand everything   ☐ I have a question   ☐ I need help',
    value: { land: ['Independence and patriotism', '“The homeland is the mother of the people”'], unity: ['Unity and solidarity', '“Without unity there is no life”'], law: ['Law and order', '“Without order there is no country” – Bauyrzhan Momyshuly'], work: ['Hard work and professional skill', '“Prosperity comes from work”'], make: ['Creativity and innovation', '“The strong defeats one, the learned defeats a thousand”'] },
  },
};
export const VALUES = Object.keys(T.kk.value);
/** Ends of the four stages: 5, 14, 32 and 45 minutes of the model, and the same shares of a shorter lesson. */
export const stageEnds = v => ({ 45: [5, 14, 32, 45], 40: [5, 13, 29, 40], 35: [4, 12, 25, 35] })[lessonMinutes(v)];
const jigsaw = v => ({ 45: 7, 40: 6, 35: 5 })[lessonMinutes(v)];
/** Marks of a lesson: ten, and one more for task C. */
export const MARKS = { say: 1, expert: 2, table: 2, a: 2, b: 1, test: 1, life: 1 };

/** Checks what the AI has sent. An unfinished plan is refused, so that the model is asked once more. */
export function normalizeLesson(raw) {
  const need = (ok, what) => { if (!ok) throw Error(what) }, pair = (v, a = 'text', b = 'answer') => ({ q: str(v?.[a]), a: str(v?.[b]) });
  const hook = pair(raw?.hook, 'question'), terms = list(raw?.terms).map(x => [str(x?.[0], 120), str(x?.[1], 500)]).filter(x => x[0] && x[1]).slice(0, 5);
  const heads = list(raw?.table?.heads).map(x => str(x, 60)).filter(Boolean).slice(0, 4), rows = list(raw?.table?.rows).map(x => list(x).map(y => str(y, 200))).filter(x => x.length === heads.length + 1 && x.every(Boolean)).slice(0, 5);
  const tasks = ['a', 'b', 'c'].map(k => ({ ...pair(raw?.tasks?.[k]), does: bare(str(raw?.tasks?.[k]?.criterion, 200)) })), quiz = list(raw?.quiz).map(x => pair(x, 'question')).filter(x => x.q && x.a).slice(0, 4), life = pair(raw?.life), home = ['a', 'b', 'c'].map(k => bare(str(raw?.home?.[k], 500))), aims = list(raw?.aims).map(x => bare(str(x, 300))).filter(Boolean).slice(0, 5);
  need(aims.length >= 2, 'aims кемінде 2 болсын'); need(hook.q && hook.a, 'hook толық емес'); need(terms.length >= 2, 'terms кемінде 3 болсын');
  need(heads.length >= 2 && new Set(heads).size === heads.length && rows.length >= 2, 'table: heads 3 атау, әр жолда белгі мен әр топтың жауабы болсын');
  need(tasks.every(x => x.q && x.a), 'tasks: a, b, c тапсырмасы мен жауабы толық болсын'); need(quiz.length >= 3, 'quiz 3 сұрақ болсын'); need(life.q && life.a, 'life толық емес'); need(home.every(Boolean), 'home: a, b, c толық болсын');
  return { section: str(raw.section, 300), aims, value: VALUES.includes(raw.value) ? raw.value : 'make', hook, terms, book: str(raw.book), example: pair(raw.example), study: bare(str(raw.study, 400)), heads, rows, tasks, quiz, life, scenes: heads.map((_, i) => str(list(raw.picture)[i], 300) || rows.map(x => `${x[0]}: ${x[i + 1]}`).join(', ')), ask: str(raw.ask, 300).replace(/^[«"“]+|[»"”]+$/g, ''), home, resources: list(raw.resources).map(x => str(x, 120)).filter(Boolean).slice(0, 4) };
}
const LINE = '…';
/** An empty form, for a teacher who writes everything alone or when there is no AI. */
export const blankLesson = () => { const two = { question: LINE, text: LINE, answer: LINE }; return { blank: true, ...normalizeLesson({ aims: [LINE, LINE, LINE], hook: two, terms: Array(3).fill([LINE, LINE]), book: LINE, example: two, study: LINE, table: { heads: ['1', '2', '3'], rows: Array(3).fill(Array(4).fill(LINE)) }, tasks: { a: { ...two, criterion: LINE }, b: { ...two, criterion: LINE }, c: { ...two, criterion: LINE } }, quiz: Array(3).fill(two), life: two, ask: LINE, home: { a: LINE, b: LINE, c: LINE }, resources: [] }) } };

const r = (t, o) => ({ t, ...o }), B = t => r(t, { b: 1 }), N = t => r(t, { i: 1, c: 'grey' }), G = t => r(t, { b: 1, c: 'green' }), p = (runs, o) => ({ k: 'p', runs: [runs].flat(Infinity).map(x => typeof x === 'string' ? r(x) : x).filter(x => x && x.t), ...o }), cell = (...blocks) => blocks.filter(Boolean).map(x => x.k ? x : p(x));
const table = (kind, widths, rows) => ({ k: 'table', kind, widths, rows }), mid = x => p(x, { center: 1 }), head = a => a.map(t => cell(mid(B(t))));
/** The plan as blocks. `o` holds what the teacher has entered. */
export function planOfLesson(d, o) {
  const t = T[o.lang] || T.kk, ends = stageEnds(o.minutes), part = jigsaw(o.minutes), M = MARKS, n = d.heads.length, quote = o.lang === 'en' ? ['“', '”'] : ['«', '»'];
  const goals = String(o.objective || '').split('\n').map(x => x.trim()).filter(Boolean).map(x => /^(\d+(?:\.\d+)+)\.?\s*[–—-]?\s*(.+)$/.exec(x) || [x, '', x]), [val, saying] = t.value[d.value];
  const stage = i => cell(B(t.stages[i]), p(r(`${i ? ends[i - 1] : 0}–${ends[i]} ${t.min}`, { b: 1, big: 1 }))), mark = (name, m) => [r(name + ' – '), B(String(m))], info = (a, ...b) => [cell(B(a)), { span: 2, blocks: b.length ? cell(...b) : cell(p('')) }], h2 = (x, more) => p(r(x, { b: 1, c: 'blue', big: 1 }), { h: 2, ...more });
  const small = [1310, ...Array(n).fill(Math.floor(3700 / n))], wide = [2835, ...Array(n).fill(Math.floor(8500 / n))];
  return [
    ...(o.school ? [mid(o.school)] : []), p(t.ok, { right: 1 }), p(t.deputy, { right: 1 }), p(r(t.title, { b: 1, c: 'blue', big: 1 }), { h: 1, center: 1 }),
    table('info', [3300, 4000, 4040], [
      info(t.subject, o.subject), info(t.section, o.section || d.section), info(t.teacher, o.teacher || ''), info(t.date, String(o.date || '').replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$3.$2.$1')),
      [cell([B(t.grade), r(String(o.grade))]), cell(B(t.present)), cell(B(t.absent))], info(t.topic, B(o.topic)),
      info(t.objectives, ...(goals.length ? goals.map(x => [B(x[1]), r(x[1] ? ' – ' : ''), r(x[2])]) : [N(t.unset)])),
      info(t.aims, ...d.aims.map((x, i) => `- ${x}${i < d.aims.length - 1 ? ';' : '.'}`)), info(t.values, [r(t.program), B(val), r('. '), r(saying + '.')]),
    ]),
    h2(t.course), table('course', [1720, 5230, 1560, 1440, 1390], [
      head(t.cols),
      [stage(0), cell([B(t.start), r(t.split(n)), r(d.heads.map(x => quote[0] + x + quote[1]).join(', ') + '. '), N(t.form)], [B(t.hook), N(d.hook.q + ' '), G(d.hook.a)]), cell(...t.does[0]), cell([B(t.thumb[0]), r(t.thumb[1])]), cell(...(d.resources.length ? d.resources : [t.textbook.replace(/: $/, '')]))],
      [stage(1), cell(B(t.theory), ...d.terms.map(x => [r('– '), B(x[0]), r(' – '), r(x[1])]), !d.blank && { k: 'art', id: '', topic: o.topic, lang: o.lang || 'kk', heads: d.heads, scenes: d.scenes }, d.book && [B(t.book), r(d.book)], d.example.q && [B(t.show), r(d.example.q + ' '), G(d.example.a)]), cell(...t.does[1]), cell([r(t.oral[0] + ' – '), B(M.say + t.oral[1])]), cell([r(t.textbook), r(quote[0] + o.topic + quote[1])])],
      [stage(2), cell([B(t.first(part)), r(t.study), N(d.study ? d.study + '. ' : ''), N(t.levels[3])], [B(t.second(part)), r(t.mix)],
        table('inner', small, [head(['', ...d.heads]), ...d.rows.map(x => x.map(y => cell(mid(y))))]),
        ...d.tasks.map((x, i) => [B(i ? 'ABC'[i] + '. ' : t.own), r(x.q + ' '), N(t.levels[i] + ' '), G(x.a)])),
      cell(...t.does[2]), cell(mark(t.marks[0], M.expert), mark(t.marks[1], M.table), mark('A', M.a), mark('B', M.b), mark('C', '+1')), cell(t.cards, t.add)],
      [stage(3), cell([B(t.quiz), N(t.levels[4]), r(':')], ...d.quiz.map((x, i) => [r(`${i + 1}) ${x.q} `), G(x.a)]), [B(t.life), r(d.life.q + ' '), N(t.levels[5] + ' '), G(d.life.a)],
        d.ask && [B(t.ai), r(t.write[o.grade < 8 ? 0 : 1]), N(quote[0] + d.ask + quote[1]), r('. ' + t.check)], [B(t.home), r(d.home.map((x, i) => `${'ABC'[i]} – ${x}`).join('; ') + '.')], B(t.reflect)),
      cell(...t.does[3]), cell(mark(t.marks[2], M.test), mark(t.marks[3], M.life), [r(t.total), B('10'), r(' (+1)')]), cell('ChatGPT, Gemini')],
    ]),
    h2(t.key), ...d.tasks.map((x, i) => p([B('ABC'[i] + ': '), G(x.a)], { key: 1 })), p([B(t.marks[2] + ': '), G(d.quiz.map((x, i) => `${i + 1}) ${bare(x.a)}`).join('; ') + '.')], { key: 1 }), p([B(t.marks[3] + ': '), G(d.life.a)], { key: 1 }),
    h2(t.sheet), table('marks', [760, 7280, 1600, 1700], [head(t.mcols),
      ...[[t.crit[0], M.expert], [t.crit[1], M.table], ['A: ' + (d.tasks[0].does || d.tasks[0].q), M.a], ['B: ' + (d.tasks[1].does || d.tasks[1].q), M.b], [t.crit[2], M.test], [t.crit[3], M.life], [t.crit[4], M.say], [`C: ${d.tasks[2].does || d.tasks[2].q} ${t.bonus}`, '+1']].map(([x, m], i) => [cell(mid(String(i + 1))), cell(x), cell(mid(String(m))), cell(p(''))]),
      [cell(p('')), cell([B(t.all), r(t.scale)]), cell(mid(B('10'))), cell(p(''))]]),
    { k: 'page' }, h2(t.work, { center: 1 }), mid(o.topic), p(t.name), p(B(t.table)), table('sheet', wide, [head(['', ...d.heads]), ...d.rows.map(x => [cell(mid(x[0])), ...d.heads.map(() => cell(p('')))])]),
    ...d.tasks.flatMap((x, i) => [p([B(`${i + 2}. ${'ABC'[i]}. `), r(x.q)]), { k: 'rule', n: 2 }]), p([B('5. ' + t.life), r(d.life.q)]), { k: 'rule', n: 2 }, p([B(t.self), r(t.faces)]),
  ];
}
export const packPlan = blocks => JSON.stringify({ plan: 1, blocks });
export const renderLesson = (d, o) => packPlan(planOfLesson(d, o));

const KINDS = ['info', 'course', 'inner', 'marks', 'sheet'], COLORS = ['blue', 'green', 'grey'];
/** Keeps only what a plan may hold: another teacher's plan comes from the library and is not trusted. */
export function cleanPlan(blocks, deep = 0) {
  const on = (b, ...k) => Object.fromEntries(k.filter(x => b[x]).map(x => [x, 1]));
  return list(blocks).slice(0, 400).flatMap(b => {
    if (b?.k === 'p') return [{ k: 'p', runs: list(b.runs).filter(x => x?.t).map(x => ({ t: String(x.t), ...on(x, 'b', 'i', 'big'), ...(COLORS.includes(x.c) ? { c: x.c } : {}) })), ...on(b, 'center', 'right', 'key'), ...([1, 2].includes(b.h) ? { h: b.h } : {}) }];
    if (b?.k === 'page') return [{ k: 'page' }];
    if (b?.k === 'rule') return [{ k: 'rule', n: Math.max(1, Math.min(20, Math.round(Number(b.n)) || 1)) }];
    if (b?.k === 'img' && /^[\w-]{1,80}$/.test(b.id)) return [{ k: 'img', id: b.id }];
    if (b?.k === 'art') { const scenes = list(b.scenes).slice(0, 4).map(x => str(x, 300)); return [{ k: 'art', id: /^[\w-]{1,80}$/.test(b.id) ? b.id : '', topic: str(b.topic, 500), lang: str(b.lang, 2), heads: list(b.heads).slice(0, 4).map(x => str(x, 60)), scenes }] }
    if (b?.k !== 'table' || deep > 2 || !KINDS.includes(b.kind)) return [];
    const widths = list(b.widths).map(w => Math.round(Number(w))).filter(w => w > 0).slice(0, 8), rows = list(b.rows).slice(0, 100).map(row => { let left = widths.length; return list(row).flatMap(c => { const span = Math.min(left, Array.isArray(c) ? 1 : Math.max(1, Math.round(Number(c?.span)) || 1)); if (!span) return []; left -= span; const inner = cleanPlan(Array.isArray(c) ? c : c?.blocks, deep + 1); return [span > 1 ? { span, blocks: inner } : inner] }) }).filter(x => x.length);
    return widths.length && rows.length ? [{ k: 'table', kind: b.kind, widths, rows }] : [];
  });
}
/** The blocks of a saved plan, or null when the material is ordinary Markdown. */
export function planIn(content) { if (!String(content).startsWith('{"plan":')) return null; try { const x = cleanPlan(JSON.parse(content).blocks); return x.length ? x : null } catch { return null } }

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** The plan as HTML; src/plan.ts reads the same HTML back after the teacher has changed it. With `edit` every cell and every part between tables is written in by itself. */
export function planHtml(blocks, { photo = id => id, edit = false } = {}) {
  const pen = edit ? ' contenteditable="true"' : '', run = x => { let s = esc(x.t).replace(/\n/g, '<br>'); if (x.i) s = `<i>${s}</i>`; if (x.b) s = `<b>${s}</b>`; return x.c || x.big ? `<span class="${[x.c, x.big && 'lg'].filter(Boolean).join(' ')}">${s}</span>` : s };
  const one = (b, deep) => {
    if (b.k === 'p') { const t = b.h ? 'h' + (b.h + 1) : 'p', cls = [b.center && 'mid', b.right && 'end', b.key && 'key'].filter(Boolean).join(' '); return `<${t}${cls ? ` class="${cls}"` : ''}>${b.runs.map(run).join('') || '<br>'}</${t}>` }
    if (b.k === 'page') return '<hr class="pagecut">'; if (b.k === 'rule') return '<div class="t-rule" contenteditable="false"></div>'.repeat(b.n); if (b.k === 'img') return `<img class="t-img" data-id="${b.id}" src="${esc(photo(b.id))}" alt="">`;
    // What is to be drawn goes along with the picture, so that it can be drawn again.
    if (b.k === 'art') return `<div class="t-art" contenteditable="false" data-art="${esc(JSON.stringify(b))}">${b.id ? `<img src="${esc(photo(b.id))}" alt="${esc(b.heads.join(', '))}">` : ''}</div>`;
    const sum = b.widths.reduce((a, c) => a + c, 0); return `<table class="t-${b.kind}" data-w="${b.widths.join()}"><colgroup>${b.widths.map(w => `<col style="width:${(w * 100 / sum).toFixed(1)}%">`).join('')}</colgroup><tbody>${b.rows.map(row => `<tr>${row.map(c => `<td${c.span ? ` colspan="${c.span}"` : ''}${deep ? '' : pen}>${(c.blocks || c).map(x => one(x, 1)).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  };
  let out = '', free = ''; const close = () => { if (free) out += `<div class="free"${pen}>${free}</div>`; free = '' };
  for (const b of blocks) if (b.k === 'table') { close(); out += one(b) } else free += one(b);
  close(); return out;
}
/** The picture of the lesson inside its plan: the block itself, so that an `id` can be put into it. */
export function artOf(blocks) { for (const b of blocks) if (b.k === 'art') return b; else if (b.k === 'table') for (const row of b.rows) for (const c of row) { const x = artOf(c.blocks || c); if (x) return x } return null }
/** Plain words of a plan, for the AI that makes questions from it. */
export function planText(blocks) {
  const flat = b => b.k === 'p' ? b.runs.map(x => x.t).join('').trim() : b.k === 'table' ? b.rows.map(row => row.map(c => (c.blocks || c).map(flat).filter(Boolean).join(' ')).filter(Boolean).join(' | ')).join('\n') : '';
  return blocks.slice(0, blocks.findIndex(b => b.k === 'page') + 1 || undefined).map(flat).filter(Boolean).join('\n');
}
