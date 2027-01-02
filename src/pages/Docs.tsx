import { Rate } from './Rate';
import { useEffect, useRef, useState } from 'react';
import { Brush, Copy, FileDown, ImagePlus, Loader2, Maximize2, Plus, Presentation, Printer, Share2, Sparkles, Trash2 } from 'lucide-react';
import { assessmentError, blankAssessment, isAssessment, isLesson, LIMITS, maxPoints, renderAssessment } from '../../shared/docs.js';
import { artOf, blankLesson, packPlan, planIn, renderLesson, type Block as PlanBlock } from '../../shared/lesson.js';
import { paintPlan, printPlan } from '../plan';
import { PlanPaper } from './PlanPaper';
import { call, go, ownSubjects, useApp, useLoad, type Material } from '../api';
import { isExam, isWide, parseBlocks, photoUrl, printDoc, saveDocx, toMarkdown, widths, type Block } from '../export';
import { savePptxShow } from '../media/files';
import { Room } from './Room';
import { asShow, Stage } from './Stage';
import { Field, Grades, Left, Modal, Note, Spin, Subjects, Writing } from '../ui';

const MAIN = ['ҚМЖ', 'БЖБ', 'ТЖБ', 'Аралық бағалау'], MORE = ['Ашық сабақ', 'Презентация', 'Жұмыс парағы', 'Зертханалық жұмыс', 'ҰБТ тесті', 'Оқу сауаттылығы', 'PISA тапсырмасы', 'Сынып сағаты', 'Ата-аналар жиналысы', 'Семинар, тренинг', 'Іс қағазы', 'Педагогикалық идея', 'Ғылыми жоба', 'Мақала', 'Баяндама', 'Эссе', 'Сценарий', 'Инфографика'];
const FAST = ['Презентация', 'Жұмыс парағы', 'Ашық сабақ'];
/** Kinds that come in several forms. */
const SUB: Record<string, string[]> = { 'Іс қағазы': ['Оқушыға мінездеме', 'Сыныпқа мінездеме', 'Жиналыс хаттамасы', 'Өтініш', 'Түсініктеме хат', 'Анықтама', 'Бұйрық жобасы', 'Есеп', 'Алғыс хат', 'Ұсыныс хат', 'Акт', 'Хабарлама хат'], 'Ата-аналар жиналысы': ['Ата-аналар жиналысы', 'Сынып жиналысы', 'Ата-анамен жеке кездесу', 'Ата-аналарға арналған тренинг'], 'Семинар, тренинг': ['Семинар', 'Тренинг', 'Шеберлік сабағы (мастер-класс)', 'Коучинг'], 'Мақала': ['Әдістемелік мақала', 'Ғылыми-педагогикалық мақала', 'Газетке, сайтқа мақала'], 'Баяндама': ['Педкеңеске', 'Әдістемелік бірлестікке', 'Конференцияға', 'Ата-аналарға'] }, TESTS = ['ҰБТ тесті', 'Оқу сауаттылығы'];
const ABOUT: Record<string, string> = { 'ҚМЖ': '№130 бұйрық нысанындағы сабақ барысы, жауаптар кілті, 10 балдық бағалау парағы және оқушының жұмыс парағы.', 'БЖБ': '№125 бұйрық: 5–11-сынып, 7–20 балл, 20 минут.', 'ТЖБ': '№125 бұйрық: 5–11-сынып, 20–30 балл, 40 минут.', 'Аралық бағалау': '2–4-сынып: 2026 жылғы 1 қыркүйектен БЖБ мен ТЖБ орнына.' };
const range = (kind: string) => { const l = LIMITS[kind as keyof typeof LIMITS]; return Array.from({ length: l.max - l.min + 1 }, (_, i) => i + l.min) };
const PRACTICAL = ['Көркем еңбек'];

export function Studio({ first }: { first?: string }) {
  const { user, status, toast } = useApp();
  const [f, setF] = useState(() => {
    const base = { kind: 'ҚМЖ', subject: ownSubjects(user)[0] || 'Қазақ тілі', grade: 5, topic: '', section: '', objective: '', notes: '', date: '', quarter: '1', language: 'kk', minutes: 45, points: 10, slides: 8, sub: '', count: 10, source: '', teacher: user!.name, school: user!.school };
    try { Object.assign(base, JSON.parse(sessionStorage.getItem('studio') || '{}')) } catch { /* start fresh */ }
    const k = decodeURIComponent(first || '');
    if ([...MAIN, ...MORE].includes(k)) base.kind = k;
    return base;
  });
  const [busy, setBusy] = useState(false), [painting, setPainting] = useState(false), [error, setError] = useState(''), [sec, setSec] = useState(0), [all, setAll] = useState(false);
  const put = (x: Partial<typeof f>) => setF(o => ({ ...o, ...x }));
  const subs = SUB[f.kind], sub = subs?.includes(f.sub) ? f.sub : subs?.[0] || '';
  const kind = (k: string) => put({ kind: k, points: isAssessment(k) ? maxPoints(k, f.points) : f.points, grade: k === 'Аралық бағалау' ? Math.min(4, Math.max(2, f.grade)) : k === 'БЖБ' || k === 'ТЖБ' ? Math.max(5, f.grade) : f.grade });
  useEffect(() => sessionStorage.setItem('studio', JSON.stringify(f)), [f]);
  useEffect(() => { if (!busy) return; setSec(0); const t = setInterval(() => setSec(s => s + 1), 1000); return () => clearInterval(t) }, [busy]);
  const exam = isAssessment(f.kind), lesson = isLesson(f.kind), official = exam || lesson, wrong = assessmentError(f.kind, f.grade);
  const finish = async (content: string) => { const r = await call<{ id: string }>('POST', 'materials', { title: `${sub || f.kind}. ${f.topic}`.slice(0, 520), grade: f.grade, subject: f.subject, kind: f.kind, content }); go('doc/' + r.id) };
  const run = async (blank: boolean) => {
    setError('');
    if (!f.topic.trim()) return setError('Сабақтың тақырыбын жазыңыз.');
    setBusy(true);
    try {
      if (blank) { const o = { ...f, lang: f.language, points: exam ? maxPoints(f.kind, f.points) : 0 }; await finish(exam ? renderAssessment(blankAssessment(o.points), o) : renderLesson(blankLesson(), o)) }
      else { const r = await call<{ content: string }>('POST', 'generate', { ...f, sub, source: official ? '' : f.source }); if (lesson) setPainting(true); await finish(lesson ? await paintPlan(r.content, f.subject, f.grade) : r.content); toast('Құжат дайын. Қолданар алдында тексеріп шығыңыз.') }
    } catch (e) { setError((e as Error).message) }
    setBusy(false); setPainting(false);
  };
  const rest = MORE.filter(k => !FAST.includes(k)), chip = (k: string) => <button type="button" key={k} className="chip" aria-pressed={f.kind === k} onClick={() => kind(k)}>{k}</button>;
  return <><h1>Құжат құрау</h1><div className="chips kindbar" role="group" aria-label="Құжат түрі">{[...MAIN, ...FAST].map(chip)}{!all && rest.includes(f.kind) && chip(f.kind)}<button type="button" className="chip dash" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Жасыру' : `Тағы ${rest.length} түрі`}</button></div>
    {all && <div className="chips rest" role="group" aria-label="Басқа материалдар">{rest.map(chip)}</div>}{ABOUT[f.kind] && <p className="sub">{ABOUT[f.kind]}</p>}
    <form className="form" onSubmit={e => { e.preventDefault(); if (status.ai) run(false); else if (official) run(true) }}>
      <div className="full"><Field label={exam && f.kind === 'ТЖБ' ? 'Тоқсанда өтілген тақырыптар' : 'Тақырып'}><input maxLength={500} value={f.topic} placeholder="Мысалы: Квадрат теңдеулер" onChange={e => put({ topic: e.target.value })} /></Field></div>
      <Field label="Пән"><Subjects value={f.subject} set={subject => put({ subject })} /></Field><Field label="Сынып"><Grades value={f.grade} set={grade => put({ grade })} /></Field>
      {lesson && <Field label="Сабақ ұзақтығы"><select value={f.minutes} onChange={e => put({ minutes: +e.target.value })}>{[45, 40, 35].map(x => <option key={x} value={x}>{x} минут</option>)}</select></Field>}
      {exam && <><Field label="Ең жоғары балл"><select value={maxPoints(f.kind, f.points)} onChange={e => put({ points: +e.target.value })}>{range(f.kind).map((x: number) => <option key={x}>{x}</option>)}</select></Field><Field label="Тоқсан"><select value={f.quarter} onChange={e => put({ quarter: e.target.value })}>{[1, 2, 3, 4].map(x => <option key={x}>{x}</option>)}</select></Field></>}
      {f.kind === 'Презентация' && <Field label="Слайд саны"><input type="number" min={3} max={15} value={f.slides} onChange={e => put({ slides: +e.target.value })} /></Field>}
      {subs && <Field label="Түрі"><select value={sub} onChange={e => put({ sub: e.target.value })}>{subs.map(x => <option key={x}>{x}</option>)}</select></Field>}{TESTS.includes(f.kind) && <Field label="Тапсырма саны"><select value={f.count} onChange={e => put({ count: +e.target.value })}>{(f.kind === 'ҰБТ тесті' ? [10, 15, 20, 25] : [5, 10, 15, 20]).map(x => <option key={x}>{x}</option>)}</select></Field>}
      {official && <div className="full"><Field label="Оқу мақсаты" hint="Кодымен бірге оқу бағдарламасынан көшіріңіз. Бос қалдырсаңыз, құжатта «нақтылау керек» деп белгіленеді."><textarea rows={2} maxLength={1500} value={f.objective} onChange={e => put({ objective: e.target.value })} /></Field></div>}
      {!official && <div className="full"><Field label={f.kind === 'Іс қағазы' ? 'Құжатқа кіретін мәліметтер' : 'Пайдаланатын мәтін (міндетті емес)'} hint={f.kind === 'Іс қағазы' ? 'Оқушының толық аты-жөнін жазбаңыз, оны дайын құжатта өзіңіз толтырасыз.' : undefined}><textarea rows={3} maxLength={8000} value={f.source} onChange={e => put({ source: e.target.value })} /></Field></div>}
      <details className="opt full"><summary>Қосымша: {lesson ? 'бөлім, күні, мұғалім, мектеп, ' : exam ? 'бөлім, ' : ''}тіл, тілек</summary><div className="form">
        <Field label="Құжат тілі"><select value={f.language} onChange={e => put({ language: e.target.value })}><option value="kk">Қазақша</option><option value="ru">Орысша</option><option value="en">Ағылшынша</option></select></Field>{official && <Field label="Бөлім"><input maxLength={300} value={f.section} onChange={e => put({ section: e.target.value })} /></Field>}{lesson && <Field label="Күні"><input type="date" value={f.date} onChange={e => put({ date: e.target.value })} /></Field>}{lesson && <><Field label="Педагогтің Т.А.Ә."><input maxLength={150} value={f.teacher} onChange={e => put({ teacher: e.target.value })} /></Field><Field label="Мектеп"><input maxLength={150} value={f.school} onChange={e => put({ school: e.target.value })} /></Field></>}
        <div className="full"><Field label="ЖИ-ге қосымша тілек"><textarea rows={2} maxLength={1000} value={f.notes} placeholder="Мысалы: топтық жұмыс көбірек болсын, екі оқушыға жеңілдетілген тапсырма" onChange={e => put({ notes: e.target.value })} /></Field></div></div></details>
      {wrong && <Note bad>{wrong}</Note>}{exam && !wrong && PRACTICAL.includes(f.subject) && <Note>Бұл пәннен көп жағдайда БЖБ мен ТЖБ өткізілмейді, «есептелінді» қойылады. Мектебіңіздің бағалау тәртібін тексеріңіз.</Note>}{error && <Note bad>{error}</Note>}
      <div className="row full"><button className="btn" disabled={busy || !status.ai || Boolean(wrong)}>{busy ? <Loader2 className="turn" size={18} /> : <Sparkles size={18} />}{busy ? `${painting ? 'Суреті салынуда' : 'Дайындалуда'}… ${sec} с` : 'ЖИ-мен құрастыру'}</button>{official && <button type="button" className="btn plain" disabled={busy || Boolean(wrong)} onClick={() => run(true)}>Бос үлгіні ашу</button>}</div><Writing busy={busy} />
      <div className="full"><Left /></div>
      {!status.ai && <Note>ЖИ кілті қосылмаған.{official ? ' Бос үлгі ЖИ-сіз де ашылады.' : ' Бұл материал түрі ЖИ-ді қажет етеді.'}</Note>}</form></>;
}

/** Edits plain text in place; React never rewrites it while the cursor is inside. */
function Text({ value, save, tag: T, off }: { value: string; save: (s: string) => void; tag: 'h1' | 'h2' | 'h3' | 'p' | 'div' | 'figcaption'; off: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { if (ref.current && document.activeElement !== ref.current && ref.current.innerText !== value) ref.current.innerText = value }, [value]);
  return <T ref={ref as never} contentEditable={off ? undefined : 'plaintext-only'} suppressContentEditableWarning onInput={e => save(e.currentTarget.innerText.replace(/\u00a0/g, ' ').replace(/\n$/, ''))} />;
}
export function Editor({ id }: { id: string }) {
  const { user, status, toast } = useApp(), { data, error } = useLoad<{ material: Material; mine: boolean }>('material?id=' + id);
  const [doc, setDoc] = useState<{ title: string; blocks: Block[]; plan: PlanBlock[] | null; published: number } | null>(null), [state, setState] = useState<'saved' | 'dirty' | 'saving' | 'failed'>('saved'), [photo, setPhoto] = useState(false), [board, setBoard] = useState(false), [drawing, setDrawing] = useState(false);
  const now = useRef(doc), timer = useRef(0), dirty = useRef(false);
  now.current = doc;
  useEffect(() => { if (data) { const plan = planIn(data.material.content); setDoc({ title: data.material.title, plan, blocks: plan ? [] : parseBlocks(data.material.content), published: data.material.published }) } }, [data]);
  const m = data?.material, mine = Boolean(data?.mine);
  const write = async (published?: boolean) => {
    const d = now.current;
    if (!d || !m || !mine) return;
    clearTimeout(timer.current); dirty.current = false; setState('saving');
    try {
      const r = await call<{ published: number }>('POST', 'materials', { id, title: d.title.trim() || m.title, grade: m.grade, subject: m.subject, kind: m.kind, content: d.plan ? packPlan(d.plan) : toMarkdown(d.blocks), published: published ?? d.published > 0 });
      setDoc(x => x && { ...x, published: r.published }); setState(dirty.current ? 'dirty' : 'saved');
      return r.published;
    } catch (e) { dirty.current = true; setState('failed'); toast((e as Error).message, true) }
  };
  const last = useRef(write); last.current = write;
  useEffect(() => { const f = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault() }; addEventListener('beforeunload', f); return () => { removeEventListener('beforeunload', f); clearTimeout(timer.current); if (dirty.current) last.current() } }, []);
  const change = (x: Partial<NonNullable<typeof doc>>) => { setDoc(d => d && { ...d, ...x }); dirty.current = true; setState('dirty'); clearTimeout(timer.current); timer.current = window.setTimeout(() => last.current(), 1500) };
  if (error) return <Note bad>{error}</Note>;
  if (!doc || !m) return <Spin />;
  const { blocks, plan } = doc, md = () => plan ? packPlan(plan) : toMarkdown(blocks), set = (i: number, b: Block | null) => change({ blocks: b ? blocks.map((x, k) => k === i ? b : x) : blocks.filter((_, k) => k !== i) });
  const cell = (i: number, r: number, c: number, s: string) => { const b = now.current!.blocks[i]; if (b.t === 'table') set(i, { ...b, rows: b.rows.map((x, y) => y === r ? x.map((v, z) => z === c ? s : v) : x) }) };
  const out = async (f: () => Promise<unknown>) => { try { await f() } catch (e) { console.error(e); toast('Файлды дайындау мүмкін болмады. Қайталап көріңіз.', true) } };
  // The teacher may write while the picture is being drawn, so only its number is put into what is on the page by then.
  const redraw = async () => { setDrawing(true); try { const x = planIn(await paintPlan(md(), m.subject, m.grade, true)), id = x && artOf(x)?.id, next = now.current?.plan && structuredClone(now.current.plan), art = next && artOf(next); if (id && art) { art.id = id; change({ plan: next }) } } catch (e) { toast((e as Error).message, true) } setDrawing(false) };
  return <div className="editor"><div className="bar2"><textarea className="title" aria-label="Атауы" rows={Math.ceil(doc.title.length / 55) || 1} value={doc.title} readOnly={!mine} maxLength={520} onChange={e => change({ title: e.target.value.replace(/\n/g, ' ') })} />
    <span className="state" role="status">{!mine ? `Авторы басқа ұстаз` : { saved: 'Сақталды', dirty: 'Өзгеріс бар', saving: 'Сақталуда…', failed: 'Сақталмады' }[state]}</span></div>
    <div className="row tools">{m.kind === 'Презентация' && <><button className="btn" onClick={() => setBoard(true)}><Maximize2 size={18} />Үлкейтіп көрсету</button><button className="btn plain" onClick={() => out(() => savePptxShow(asShow(md(), doc.title)))}><Presentation size={18} />PowerPoint</button></>}<button className={m.kind === 'Презентация' ? 'btn plain' : 'btn'} onClick={() => out(() => saveDocx(md(), doc.title))}><FileDown size={18} />Word</button><button className="btn plain" onClick={() => { if (!(plan ? printPlan(plan, doc.title) : printDoc(md(), doc.title))) toast('Браузер жаңа терезені бөгеді. Рұқсат беріп, қайталаңыз.', true) }}><Printer size={18} />Басып шығару, PDF</button>
      {mine ? <>{plan && artOf(plan) && <button className="btn plain" disabled={drawing || !status.ai} onClick={redraw}>{drawing ? <Loader2 className="turn" size={18} /> : <Brush size={18} />}{drawing ? 'Салынуда…' : artOf(plan)!.id ? 'Суретті қайта салу' : 'Сурет салу'}</button>}<button className="btn plain" onClick={() => setPhoto(true)}><ImagePlus size={18} />Фото қосу</button><button className="btn plain" onClick={() => change(plan ? { plan: [...plan, { k: 'p', runs: [{ t: 'Жаңа абзац' }] }] } : { blocks: [...blocks, { t: 'p', text: 'Жаңа абзац' }] })}><Plus size={18} />Абзац</button>{state === 'failed' && <button className="btn" onClick={() => write()}>Қайта сақтау</button>}<button className="btn plain" onClick={async () => { const p = await write(!doc.published); if (p !== undefined) toast(p === 1 ? 'Кітапханаға қосылды' : p === 2 ? 'Әкімшіге тексеруге жіберілді' : 'Кітапханадан алынды') }}><Share2 size={18} />{doc.published ? 'Кітапханадан алу' : 'Кітапханаға ұсыну'}</button></>
        : <button className="btn plain" onClick={() => out(async () => { const r = await call<{ id: string }>('POST', 'materials', { ...m, id: undefined, published: false }); toast('Көшірме өзіңізге сақталды'); go('doc/' + r.id) })}><Copy size={18} />Көшірмесін алу</button>}</div>
    {mine && <p className="sub">Кез келген ұяшықты басып, мәтінін түзетіңіз. Өзгеріс өздігінен сақталады.</p>}
    <div className="scroll"><article className={'paper' + (plan ? ' planpaper' : isWide(blocks) ? ' wide' : '')}>{plan && <PlanPaper plan={plan} off={!mine} save={x => change({ plan: x })} />}{blocks.map((b, i) => <div className="block" key={i + b.t}>{b.t === 'table'
      ? <table><colgroup>{widths(b.rows[0].length, isExam(blocks)).map((w, k) => <col key={k} style={{ width: w + '%' }} />)}</colgroup><tbody>{b.rows.map((r, y) => <tr key={y}>{r.map((c, x) => { const H = (b.head ? y === 0 : x === 0) ? 'th' : 'td'; return <H key={x}><Text tag="div" off={!mine} value={c} save={s => cell(i, y, x, s)} /></H> })}</tr>)}</tbody></table>
      : b.t === 'img' ? <figure><img src={photoUrl(b.id)} alt={b.text} /><Text tag="figcaption" off={!mine} value={b.text} save={s => set(i, { ...b, text: s })} /></figure>
        : b.t === 'lines' || b.t === 'box' || b.t === 'page' ? <Room b={b} />
        : <Text tag={b.t === 'p' ? 'p' : (['h1', 'h2', 'h3'] as const)[Math.min(3, b.level) - 1]} off={!mine} value={b.text} save={s => set(i, { ...b, text: s })} />}
      {mine && <span className="ops">{b.t === 'table' && b.rows[0].length > 2 && <button title="Жол қосу" aria-label="Кестеге жол қосу" onClick={() => set(i, { ...b, rows: [...b.rows, Array(b.rows[0].length).fill('')] })}><Plus size={15} /></button>}<button title="Өшіру" aria-label="Бұл бөлікті өшіру" onClick={() => { if (b.t !== 'table' || confirm('Кесте өшірілсін бе?')) set(i, null) }}><Trash2 size={15} /></button></span>}</div>)}</article></div>
    <Rate kind="material" id={id} title="Материалды бағалаңыз" />
    {board && blocks.length > 0 && <Stage d={asShow(md(), doc.title)} from={0} close={() => setBoard(false)} />}
    {photo && <PhotoPick close={() => setPhoto(false)} pick={(pid, name) => { change(plan ? { plan: [...plan, { k: 'img', id: pid }] } : { blocks: [...blocks, { t: 'img', id: pid, text: name }] }); setPhoto(false); toast('Фото құжаттың соңына қосылды') }} />}{user!.role === 'admin' && !mine && <p className="sub">Бұл материалды әкімші ретінде көріп отырсыз.</p>}</div>;
}
export function PhotoPick({ close, pick }: { close: () => void; pick: (id: string, name: string) => void }) {
  const { data, error } = useLoad<{ photos: { id: string; name: string }[] }>('photos');
  return <Modal title="Фото таңдау" close={close}>{error ? <Note bad>{error}</Note> : !data ? <Spin /> : data.photos.length ? <div className="pics">{data.photos.map(p => <button key={p.id} onClick={() => pick(p.id, p.name)}><img src={photoUrl(p.id)} alt={p.name} loading="lazy" /></button>)}</div> : <p>Фото әлі жоқ. <a href="#/photos">Фото бөлімінде</a> жүктеңіз не ЖИ-мен салдырыңыз.</p>}</Modal>;
}
