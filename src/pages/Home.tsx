import { Rate } from './Rate';
import { art, subjectArt } from '../art';
import { ART3D, MODES } from '../games/list';
import { useMemo, useState } from 'react';
import { Play, Trash2 } from 'lucide-react';
import { call, date, GAME, useApp, useLoad, type Material } from '../api';
import { link, toolOf } from '../media/kinds';
import lensPic from '../assets/lab/ohm.webp';
import questArt from '../assets/quest.webp';
import { Chips, More, Note, plain, Spin, Subjects } from '../ui';
import { Finder } from './Tools2';

export function Rows({ list, remove, author, play }: { list: Material[]; play?: (m: Material) => void; remove?: (m: Material) => void; author?: boolean }) {
  return <ul className="rows">{list.map(m => <li key={m.id}><img className="thumb" src={subjectArt(m.subject)} alt="" loading="lazy" width="64" height="48" /><a href={link(m)}><b className={'tag ' + (m.kind === GAME ? 'g' : ['БЖБ', 'ТЖБ', 'Аралық бағалау'].includes(m.kind) ? 'a' : toolOf(m.kind) ? 'v' : '')}>{m.kind === GAME ? 'Ойын' : m.kind}</b><span className="t">{m.title}</span><small>{m.subject}, {m.grade}-сынып. {author && m.author ? m.author + ', ' : ''}{date(m.created)}{!author && m.published === 1 && '. Кітапханада'}{!author && m.published === 2 && '. Әкімшінің тексеруінде'}{m.stars ? <span className="voices">{`★ ${m.stars} (${m.voices} баға)`}</span> : null}</small></a>{play && <button className="btn plain sm" onClick={() => play(m)}><Play size={16} />Ойнау</button>}{remove && <button className="icon" aria-label={`Өшіру: ${m.title}`} onClick={() => remove(m)}><Trash2 size={18} /></button>}</li>)}</ul>;
}
/** Eight patch cuts on a 40×40 square, drawn over the ground colour. */
const CUTS = ['M0 0H40V40z', 'M20 0L40 20 20 40 0 20z', 'M0 0H40L20 20zM0 40H40L20 20z', 'M0 0H20V20zM40 0V20H20zM40 40H20V20zM0 40V20H20z', 'M0 20L20 0 40 20zM0 40L20 20 40 40z', 'M14 0H26V14H40V26H26V40H14V26H0V14H14z', 'M0 0H20V20H0zM20 20H40V40H20z', 'M0 0L20 8 40 0 32 20 40 40 20 32 0 40 8 20z'];
const CLOTH: Record<string, [string, string]> = { plan: ['#00707f', '#ffd23e'], test: ['#ffd23e', '#d13f28'], game: ['#d13f28', '#fff7df'], media: ['#1f7a4c', '#8fd3e6'], other: ['#8fd3e6', '#17233b'] };
const cloth = (k: string) => CLOTH[k === GAME ? 'game' : ['ҚМЖ', 'КТЖ', 'Ашық сабақ'].includes(k) ? 'plan' : ['БЖБ', 'ТЖБ', 'Аралық бағалау', 'ҰБТ тесті'].includes(k) ? 'test' : toolOf(k) || k === 'Презентация' ? 'media' : 'other'];
/** The teacher's own quilt: every material sews in one patch, and the patch opens it. */
function MyQuilt({ list }: { list: Material[] }) {
  const n = 24, shown = list.slice(0, n), [at, setAt] = useState<Material | null>(null);
  return <section className="mine"><div className="patches">{shown.map(m => { const [a, b] = cloth(m.kind), h = [...m.id].reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7) % CUTS.length; return <a key={m.id} href={link(m)} aria-label={`${m.kind}: ${m.title}`} onMouseEnter={() => setAt(m)} onMouseLeave={() => setAt(null)} onFocus={() => setAt(m)} onBlur={() => setAt(null)}><svg viewBox="0 0 40 40" aria-hidden="true"><path fill={a} d="M0 0h40v40H0z" /><path fill={b} d={CUTS[h]} /></svg></a> })}{Array.from({ length: Math.max(0, n - shown.length) }, (_, i) => <i key={i} />)}</div>
    <p aria-live="polite">{at ? <><b>{at.title}</b> {at.kind === GAME ? 'Ойын' : at.kind}, {at.grade}-сынып</> : <><b>Менің көрпем: {list.length} шаршы</b> Әр материал бір шаршы болып тігіледі. Басып ашыңыз.</>}</p></section>;
}
const START: [string, string, string, string, string?][] = [['ҚМЖ', '№130 бұйрық нысаны', 'studio/ҚМЖ', 'pic', art('plan')], ['БЖБ', 'Бөлім бойынша, 7–20 балл', 'studio/БЖБ', 'pic', art('test')], ['ТЖБ', 'Тоқсандық, 20–30 балл', 'studio/ТЖБ', 'pic', art('exam')], ['Презентация', 'Слайдтар, PowerPoint', 'studio/Презентация', 'pic', art('pres')],
  ['Ойындар', `${MODES.length} ойын, тақтада ойналады`, 'games', 'pic', ART3D.race], ['Тірі жарыс', 'Оқушылар телефоннан кіреді', 'games/live', 'pic', ART3D.space], ['3D квест', 'Топтар бөлмеден қашып шығады', 'games/quest', 'pic', questArt], ['Барлық құрал', 'Комикс, бейнедәріс, КТЖ, 3D модель', 'ai', 'pic', art('robot')],
  ['3D зертхана', 'Тәжірибе, өлшеу, есеп', 'labs', 'pic', lensPic], ['ҰБТ сынағы', '120 тапсырма, 140 балл', 'ubt', 'pic', art('books')], ['Олимпиада', '1–11-сынып жинақтары', 'olymp', 'pic', subjectArt('Математика')], ['ЖИ көмекші', 'Сұрағыңызға бірден жауап', 'chat', 'pic', subjectArt('Информатика')]];
const drop = async (m: Material, done: () => void, toast: (s: string, bad?: boolean) => void) => { if (!confirm(`«${m.title}» өшірілсін бе? Қайтару мүмкін емес.`)) return; try { await call('DELETE', 'materials', { id: m.id }); toast('Материал өшірілді'); done() } catch (e) { toast((e as Error).message, true) } };
export function Dashboard() {
  const { user, status, toast } = useApp(), { data, error, reload } = useLoad<{ materials: Material[] }>('materials'), list = data?.materials || [];
  return <><h1>Қайырлы күн, {user!.name}!</h1>
    <Finder materials={list}>
      <div className="quick">{START.map(([n, about, to, c, pic]) => <a key={n} href={'#/' + to} className={c}><img src={pic} alt="" width="800" height="600" /><b>{n}</b><span>{about}</span></a>)}</div>
      {!status.ai && <Note>ЖИ әлі қосылмаған. Бос үлгіні өзіңіз толтыра аласыз, ал ЖИ үшін {user!.role === 'admin' ? 'серверге GEMINI_API_KEY не OPENAI_API_KEY енгізіңіз.' : 'әкімшіге хабарласыңыз.'}</Note>}
      <div className="head"><h2>Соңғы материалдар</h2>{list.length > 5 && <a className="btn plain" href="#/mine">Бәрін көру ({list.length})</a>}</div>
      {error ? <Note bad>{error}</Note> : !data ? <Spin /> : <div className="latest">{list.length ? <Rows list={list.slice(0, 5)} remove={m => drop(m, reload, toast)} /> : <p className="empty">Мұнда өзіңіз жасаған жоспарлар мен ойындар тұрады. Алғашқысын жоғарыдан бастаңыз.</p>}<MyQuilt list={list} /></div>}
      <Rate kind="site" title="Elainplair-ai сізге ұнай ма?" once />
    </Finder></>;
}
/** Everything the teacher has made, by kind. */
export function MinePage() {
  const { toast } = useApp(), { data, error, reload } = useLoad<{ materials: Material[] }>('materials'), [q, setQ] = useState(''), [k, setK] = useState(''), all = data?.materials || [];
  const kinds = useMemo(() => { const n = new Map<string, number>(); for (const m of all) n.set(m.kind, (n.get(m.kind) || 0) + 1); return [...n].sort((a, b) => b[1] - a[1]) }, [data]), now = kinds.some(x => x[0] === k) ? k : '';
  const list = all.filter(m => (!now || m.kind === now) && plain(m.title + ' ' + m.subject + ' ' + m.kind).includes(plain(q)));
  return <><div className="head"><h1>Материалдарым</h1>{all.length > 0 && <input type="search" placeholder="Іздеу" aria-label="Материал іздеу" value={q} onChange={e => setQ(e.target.value)} />}</div>
    {kinds.length > 1 && <Chips label="Материал түрі" value={now} set={setK} items={[['', 'Бәрі', all.length], ...kinds.map(([n, c]) => [n, n === GAME ? 'Ойын' : n, c] as const)]} />}
    {error ? <Note bad>{error}</Note> : !data ? <Spin /> : list.length ? <More key={now + q} list={list} n={20}>{part => <Rows list={part} remove={m => drop(m, reload, toast)} />}</More> : <p className="empty">{all.length ? 'Ештеңе табылмады. Басқа сөзбен іздеп көріңіз.' : 'Әзірге бос. Басты беттен алғашқы материалыңызды жасаңыз.'}</p>}</>;
}
export function LibraryPage() {
  const { data, error } = useLoad<{ materials: Material[] }>('materials?scope=library'), [q, setQ] = useState(''), [s, setS] = useState(''), [k, setK] = useState('');
  const kinds = useMemo(() => [...new Set(data?.materials.map(m => m.kind))], [data]);
  const list = (data?.materials || []).filter(m => (!s || m.subject === s) && (!k || m.kind === k) && plain(m.title).includes(plain(q)));
  return <><div className="cover"><div><h1>Кітапхана</h1><p>Әріптестер бөліскен, әкімші тексерген материалдар. Ашып, көшірмесін өзіңізге сақтай аласыз.</p></div><img src={art('books')} alt="" width="800" height="600" /></div>
    <div className="filters"><input type="search" placeholder="Тақырып бойынша іздеу" aria-label="Іздеу" value={q} onChange={e => setQ(e.target.value)} /><Subjects value={s} set={setS} all="Барлық пән" /><select aria-label="Түрі" value={k} onChange={e => setK(e.target.value)}><option value="">Барлық түрі</option>{kinds.map(x => <option key={x}>{x}</option>)}</select></div>
    {error ? <Note bad>{error}</Note> : !data ? <Spin /> : list.length ? <More key={q + s + k} list={list} n={20}>{part => <Rows list={part} author />}</More> : <p className="empty">{data.materials.length ? 'Сүзгіге сай материал жоқ.' : 'Кітапхана әзірге бос. Өз материалыңызды ашып, «Кітапханаға ұсыну» түймесін басыңыз.'}</p>}</>;
}
