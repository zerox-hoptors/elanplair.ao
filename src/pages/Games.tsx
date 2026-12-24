import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Loader2, Play, Plus, Share2, Sparkles, Trash2 } from 'lucide-react';
import { bankSet, type GameSet, type Question } from '../bank';
import { call, GAME, go, SUBJECTS, useApp, useLoad, useRoute, type Material } from '../api';
import { MODES } from '../games/list';
import { Player } from '../games/Player';
import { Field, Grades, Logo, Modal, Note, Spin, Subjects } from '../ui';
import { Rows } from './Home';

const ART: Record<string, string> = { match: 'M12 20h30M12 44h30M70 20h18M70 44h18M42 20l28 24M42 44l28-24', memory: 'M14 10h20v28H14zM40 10h20v28H40zM66 10h20v28H66zM27 46h20v8H27zM53 46h20v8H53z', quiz: 'M50 8a24 24 0 1 0 .1 0M50 18v15l10 6', teams: 'M12 54V34h22v20M39 54V12h22v42M66 54V24h22v30', truth: 'M12 32l12 13 22-28M62 18l26 28M88 18L62 46', word: 'M8 22h20v20H8zM40 14h20v20H40zM72 26h20v20H72z', search: 'M40 8a20 20 0 1 0 .1 0M55 43l18 15' };
export const Modes = ({ pick }: { pick: (id: string) => void }) => <div className="modes">{MODES.map(m => <button key={m.id} className={m.is3d ? 'big3' : ''} onClick={() => pick(m.id)}>{m.is3d ? <img src={`/games/${m.id}.webp`} alt="" width="800" height="500" /> : <svg viewBox="0 0 100 64" aria-hidden="true"><path d={ART[m.id]} /></svg>}<b>{m.name}{m.is3d && <i>3D</i>}</b><span>{m.text}</span></button>)}</div>;

export function Arena({ open }: { open?: boolean }) {
  const [, m, sub] = useRoute(), { user } = useApp(), name = decodeURIComponent(sub || ''), [mode, setMode] = useState(open && MODES.some(x => x.id === m) ? m : ''), [subject, setSubject] = useState(SUBJECTS.includes(name) ? name : user?.subject && SUBJECTS.includes(user.subject) ? user.subject : 'Қазақ тілі');
  const set = useMemo(() => bankSet(subject), [subject]);
  useEffect(() => { if (open && MODES.some(x => x.id === m)) setMode(m) }, [m]);
  if (mode) return <Player set={set} mode={mode} exit={() => { setMode(''); if (open) go('arena//' + encodeURIComponent(subject)) }} />;
  const body = <><h1>Ойындар</h1>{!open && <Mine />}<div className="head"><h2>Дайын сұрақтармен ойнау</h2><Subjects value={subject} set={setSubject} /></div><Modes pick={setMode} /></>;
  return open ? <div className="arena"><header><a href="#/"><Logo /></a><a className="btn" href={user ? '#/games' : '#/login'}>{user ? 'Кабинет' : 'Кіру'}</a></header><main className="work">{body}</main></div> : body;
}
function Mine() {
  const { data, error, reload } = useLoad<{ materials: Material[] }>('materials'), { toast } = useApp(), list = data?.materials.filter(m => m.kind === GAME) || [];
  return <><div className="head"><h2>Менің жинақтарым</h2><a className="btn" href="#/game/new"><Plus size={18} />Жаңа жинақ</a></div>{error ? <Note bad>{error}</Note> : !data ? <Spin /> : list.length ? <Rows list={list} remove={async m => { if (confirm(`«${m.title}» өшірілсін бе?`)) try { await call('DELETE', 'materials', { id: m.id }); reload() } catch (e) { toast((e as Error).message, true) } }} /> : <p className="empty">Бір жинаққа сұрақ пен жұптарды жазасыз, сонда он бір ойынның бәрі сол сұрақтармен ойналады.</p>}</>;
}
const parse = (m: { title: string; subject: string; content: string }): GameSet => { let c: Partial<GameSet> = {}; try { c = JSON.parse(m.content) } catch { /* old format */ } return { title: m.title, subject: m.subject, questions: Array.isArray(c.questions) ? c.questions : [], pairs: Array.isArray(c.pairs) ? c.pairs : [] } };
export function SharedGame({ id }: { id: string }) {
  const { data, error } = useLoad<{ game: { title: string; subject: string; grade: number; content: string } }>('play?id=' + encodeURIComponent(id || '')), [mode, setMode] = useState(''), set = useMemo(() => data && parse(data.game), [data]);
  if (set && mode) return <Player set={set} mode={mode} exit={() => setMode('')} />;
  return <div className="arena"><header><a href="#/"><Logo /></a></header><main className="work">{error ? <Note bad>{error}</Note> : !set ? <Spin /> : <><h1>{set.title}</h1><p className="sub">{data!.game.subject}, {data!.game.grade}-сынып. Ойынды таңдаңыз.</p><Modes pick={setMode} /></>}</main></div>;
}

const blankQ = (): Question => ({ q: '', options: ['', '', '', ''], answer: 0, why: '' });
export function GameEditor({ id }: { id: string }) {
  const fresh = id === 'new' || !id, { user, status, toast } = useApp(), [loaded, setLoaded] = useState(fresh), [fail, setFail] = useState('');
  const [f, setF] = useState({ title: '', subject: user!.subject || SUBJECTS[0], grade: 5, questions: [blankQ()], pairs: [['', '']] as [string, string][] }), [mine, setMine] = useState(true), [topic, setTopic] = useState(''), [count, setCount] = useState(10), [busy, setBusy] = useState(''), [mode, setMode] = useState(''), [pick, setPick] = useState(false), [share, setShare] = useState('');
  useEffect(() => { if (!fresh) call<{ material: Material; mine: boolean }>('GET', 'material?id=' + id).then(r => { setF({ ...parse(r.material), grade: r.material.grade }); setMine(r.mine); setLoaded(true) }, e => setFail(e.message)) }, [id]);
  const put = (x: Partial<typeof f>) => setF(o => ({ ...o, ...x })), putQ = (i: number, x: Partial<Question>) => put({ questions: f.questions.map((q, k) => k === i ? { ...q, ...x } : q) });
  const clean = () => ({ questions: f.questions.map(q => ({ ...q, q: q.q.trim(), options: q.options.map(o => o.trim()) })).filter(q => q.q && q.options.every(Boolean) && new Set(q.options).size === 4), pairs: f.pairs.map(p => [p[0].trim(), p[1].trim()] as [string, string]).filter(p => p[0] && p[1]) });
  const half = f.questions.filter(q => q.q.trim() || q.options.some(o => o.trim())).length - clean().questions.length;
  const save = async () => {
    const c = clean();
    if (!f.title.trim()) { toast('Жинақтың атауын жазыңыз.', true); return }
    if (!c.questions.length && !c.pairs.length) { toast('Кемінде бір толық сұрақ не жұп қосыңыз.', true); return }
    if (half && !confirm(`${half} сұрақ толық емес (төрт нұсқасы әртүрлі болуы керек) және сақталмайды. Жалғастырасыз ба?`)) return;
    setBusy('save');
    try { const r = await call<{ id: string }>('POST', 'materials', { id: fresh || !mine ? undefined : id, title: f.title, subject: f.subject, grade: f.grade, kind: GAME, content: JSON.stringify(c) }); toast('Жинақ сақталды'); if (r.id !== id) go('game/' + r.id); return r.id } catch (e) { toast((e as Error).message, true) } finally { setBusy('') }
  };
  const make = async () => {
    if (!topic.trim()) { toast('Тақырыпты жазыңыз.', true); return }
    setBusy('ai');
    try { const r = await call<{ game: Pick<GameSet, 'questions' | 'pairs'> }>('POST', 'generate', { kind: GAME, topic, subject: f.subject, grade: f.grade, count }), c = clean(); put({ title: f.title || topic, questions: [...c.questions, ...r.game.questions], pairs: [...c.pairs, ...r.game.pairs] }); toast('Сұрақтар қосылды. Жауаптарын тексеріп шығыңыз.') } catch (e) { toast((e as Error).message, true) }
    setBusy('');
  };
  if (fail) return <Note bad>{fail}</Note>;
  if (!loaded) return <Spin />;
  if (mode) return <Player set={{ title: f.title || 'Ойын', subject: f.subject, ...clean() }} mode={mode} exit={() => setMode('')} />;
  return <div className="gedit"><h1>{fresh ? 'Жаңа ойын жинағы' : f.title}</h1>
    <div className="row tools"><button className="btn" onClick={() => setPick(true)}><Play size={18} />Ойнау</button><button className="btn plain" disabled={Boolean(busy)} onClick={save}>{busy === 'save' ? 'Сақталуда…' : mine ? 'Сақтау' : 'Көшірмесін сақтау'}</button>{!fresh && <button className="btn plain" onClick={() => setShare(`${location.origin}/#/play/${id}`)}><Share2 size={18} />Оқушыға жіберу</button>}<button className="btn plain" onClick={() => { const b = bankSet(f.subject), c = clean(); put({ title: f.title || b.title, questions: [...c.questions, ...b.questions], pairs: [...c.pairs, ...b.pairs] }) }}>Дайын сұрақ қосу</button></div>
    <div className="form"><Field label="Атауы"><input maxLength={200} value={f.title} onChange={e => put({ title: e.target.value })} /></Field><Field label="Пән"><Subjects value={f.subject} set={subject => put({ subject })} /></Field><Field label="Сынып"><Grades value={f.grade} set={grade => put({ grade })} /></Field></div>
    <div className="aibox"><Field label="Тақырып бойынша ЖИ сұрақ құрсын"><input maxLength={500} value={topic} placeholder="Мысалы: Фотосинтез" onChange={e => setTopic(e.target.value)} /></Field><Field label="Саны"><select value={count} onChange={e => setCount(+e.target.value)}>{[6, 10, 15, 20].map(x => <option key={x}>{x}</option>)}</select></Field><button className="btn" disabled={!status.ai || Boolean(busy)} onClick={make}>{busy === 'ai' ? <Loader2 className="turn" size={18} /> : <Sparkles size={18} />}{busy === 'ai' ? 'Құрастырылуда…' : 'Құрастыру'}</button>{!status.ai && <small>ЖИ кілті қосылмаған.</small>}</div>
    <h2>Сұрақтар</h2><ol className="qs">{f.questions.map((q, i) => <li key={i}><div className="qh"><input aria-label={`${i + 1}-сұрақ`} placeholder="Сұрақ" maxLength={300} value={q.q} onChange={e => putQ(i, { q: e.target.value })} /><button className="icon" aria-label={`${i + 1}-сұрақты өшіру`} onClick={() => put({ questions: f.questions.filter((_, k) => k !== i) })}><Trash2 size={18} /></button></div>
      <div className="opts">{q.options.map((o, k) => <label key={k} className={q.answer === k ? 'ok' : ''}><input type="radio" name={'q' + i} aria-label={`${k + 1}-нұсқа дұрыс`} checked={q.answer === k} onChange={() => putQ(i, { answer: k })} /><input aria-label={`${k + 1}-нұсқа`} placeholder={`${k + 1}-нұсқа`} maxLength={120} value={o} onChange={e => putQ(i, { options: q.options.map((x, z) => z === k ? e.target.value : x) })} /></label>)}</div><input aria-label="Түсіндірме" placeholder="Түсіндірме (міндетті емес)" maxLength={400} value={q.why} onChange={e => putQ(i, { why: e.target.value })} /></li>)}</ol>
    <button className="btn plain" onClick={() => put({ questions: [...f.questions, blankQ()] })}><Plus size={18} />Сұрақ қосу</button>
    <h2>Жұптар</h2><p className="sub">Сәйкестендіру, «Жұбын тап» және сөз ойындары осы жұптарды қолданады.</p><ul className="ps">{f.pairs.map((p, i) => <li key={i}><input aria-label="Ұғым" placeholder="Ұғым" maxLength={100} value={p[0]} onChange={e => put({ pairs: f.pairs.map((x, k) => k === i ? [e.target.value, x[1]] : x) })} /><input aria-label="Жұбы" placeholder="Анықтамасы не жұбы" maxLength={160} value={p[1]} onChange={e => put({ pairs: f.pairs.map((x, k) => k === i ? [x[0], e.target.value] : x) })} /><button className="icon" aria-label="Жұпты өшіру" onClick={() => put({ pairs: f.pairs.filter((_, k) => k !== i) })}><Trash2 size={18} /></button></li>)}</ul>
    <button className="btn plain" onClick={() => put({ pairs: [...f.pairs, ['', '']] })}><Plus size={18} />Жұп қосу</button>
    {pick && <Modal title="Ойынды таңдаңыз" close={() => setPick(false)}><Modes pick={m => { setPick(false); setMode(m) }} /></Modal>}{share && <Share url={share} close={() => setShare('')} />}</div>;
}
function Share({ url, close }: { url: string; close: () => void }) {
  const [src, setSrc] = useState(''), { toast } = useApp();
  useEffect(() => { QRCode.toDataURL(url, { width: 480, margin: 2, color: { dark: '#231015' } }).then(setSrc) }, [url]);
  return <Modal title="Оқушыға жіберу" close={close}><p>Оқушы аккаунтсыз кіреді. Сақталған соңғы нұсқасы ашылады.</p>{src && <img className="qr" src={src} alt="Ойын сілтемесінің QR коды" />}<div className="copy"><input readOnly value={url} aria-label="Сілтеме" onFocus={e => e.target.select()} /><button className="btn" onClick={() => navigator.clipboard.writeText(url).then(() => toast('Сілтеме көшірілді'), () => toast('Сілтемені қолмен белгілеп көшіріңіз.', true))}><Copy size={18} />Көшіру</button></div></Modal>;
}
