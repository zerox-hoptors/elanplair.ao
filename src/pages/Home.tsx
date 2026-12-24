import { ART3D, MODES } from '../games/list';
import { useMemo, useState } from 'react';
import { Sparkles, Trash2 } from 'lucide-react';
import { call, date, GAME, useApp, useLoad, type Material } from '../api';
import { link, toolOf } from '../media/kinds';
import { Note, Spin, Subjects } from '../ui';

export function Rows({ list, remove, author }: { list: Material[]; remove?: (m: Material) => void; author?: boolean }) {
  return <ul className="rows">{list.map(m => <li key={m.id}><a href={link(m)}><b className={'tag ' + (m.kind === GAME ? 'g' : ['БЖБ', 'ТЖБ', 'Аралық бағалау'].includes(m.kind) ? 'a' : toolOf(m.kind) ? 'v' : '')}>{m.kind === GAME ? 'Ойын' : m.kind}</b><span className="t">{m.title}</span><small>{m.subject}, {m.grade}-сынып. {author && m.author ? m.author + ', ' : ''}{date(m.created)}{!author && m.published === 1 && '. Кітапханада'}{!author && m.published === 2 && '. Әкімшінің тексеруінде'}</small></a>{remove && <button className="icon" aria-label={`Өшіру: ${m.title}`} onClick={() => remove(m)}><Trash2 size={18} /></button>}</li>)}</ul>;
}
export function Dashboard() {
  const { user, status, toast } = useApp(), { data, error, reload } = useLoad<{ materials: Material[] }>('materials'), [q, setQ] = useState('');
  const list = (data?.materials || []).filter(m => (m.title + m.subject + m.kind).toLowerCase().includes(q.toLowerCase()));
  const remove = async (m: Material) => { if (!confirm(`«${m.title}» өшірілсін бе? Қайтару мүмкін емес.`)) return; try { await call('DELETE', 'materials', { id: m.id }); toast('Материал өшірілді'); reload() } catch (e) { toast((e as Error).message, true) } };
  return <><h1>Қайырлы күн, {user!.name}!</h1>
    {!status.ai && <Note>ЖИ әлі қосылмаған. Бос үлгіні өзіңіз толтыра аласыз, ал ЖИ үшін {user!.role === 'admin' ? 'серверге GEMINI_API_KEY не OPENAI_API_KEY енгізіңіз.' : 'әкімшіге хабарласыңыз.'}</Note>}
    <div className="quick"><a href="#/studio/ҚМЖ" className="q1"><b>ҚМЖ</b><span>№130 бұйрық нысаны</span></a><a href="#/studio/БЖБ" className="q2"><b>БЖБ</b><span>Бөлім бойынша, 7–20 балл</span></a><a href="#/studio/ТЖБ" className="q3"><b>ТЖБ</b><span>Тоқсандық, 25 не 30 балл</span></a><a href="#/games" className="q4" style={{ backgroundImage: `linear-gradient(90deg,#7d1430ee,#7d143066),url(${ART3D.race})` }}><b>Ойын</b><span>{MODES.length} ойын, сұрағын ЖИ құрайды</span></a></div>
    <a className="allai" href="#/ai"><Sparkles size={22} /><b>Барлық ЖИ құрал</b><span>Комикс, бейнедәріс, 3D модель, КТЖ, ҰБТ, іс қағаздары және тағы 20-дан астам түрі</span></a>
    <div className="head"><h2>Материалдарым</h2>{Boolean(data?.materials.length) && <input type="search" placeholder="Іздеу" aria-label="Материал іздеу" value={q} onChange={e => setQ(e.target.value)} />}</div>
    {error ? <Note bad>{error}</Note> : !data ? <Spin /> : list.length ? <Rows list={list} remove={remove} /> : <p className="empty">{q ? 'Ештеңе табылмады. Басқа сөзбен іздеп көріңіз.' : 'Мұнда өзіңіз жасаған жоспарлар мен ойындар тұрады. Алғашқысын жоғарыдан бастаңыз.'}</p>}</>;
}
export function LibraryPage() {
  const { data, error } = useLoad<{ materials: Material[] }>('materials?scope=library'), [q, setQ] = useState(''), [s, setS] = useState(''), [k, setK] = useState('');
  const kinds = useMemo(() => [...new Set(data?.materials.map(m => m.kind))], [data]);
  const list = (data?.materials || []).filter(m => (!s || m.subject === s) && (!k || m.kind === k) && m.title.toLowerCase().includes(q.toLowerCase()));
  return <><h1>Кітапхана</h1><p className="sub">Әріптестер бөліскен, әкімші тексерген материалдар. Ашып, көшірмесін өзіңізге сақтай аласыз.</p>
    <div className="filters"><input type="search" placeholder="Тақырып бойынша іздеу" aria-label="Іздеу" value={q} onChange={e => setQ(e.target.value)} /><Subjects value={s} set={setS} all="Барлық пән" /><select aria-label="Түрі" value={k} onChange={e => setK(e.target.value)}><option value="">Барлық түрі</option>{kinds.map(x => <option key={x}>{x}</option>)}</select></div>
    {error ? <Note bad>{error}</Note> : !data ? <Spin /> : list.length ? <Rows list={list} author /> : <p className="empty">{data.materials.length ? 'Сүзгіге сай материал жоқ.' : 'Кітапхана әзірге бос. Өз материалыңызды ашып, «Кітапханаға ұсыну» түймесін басыңыз.'}</p>}</>;
}
