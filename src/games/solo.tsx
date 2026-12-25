// Question games for one player or the whole class together.
import { useEffect, useMemo, useRef, useState } from 'react';
import { shuffle } from '../bank';
import type { GameProps } from './flat';
import { Answers, Ask, DIRS, Lives, Pad, useArrows, useDeck, useEvery } from './ask';
import { ART3D, beep } from './list';
import { Skin } from './Skin';

export function Million({ set, done }: GameProps) {
  const all = useMemo(() => shuffle(set.questions), [set]), max = Math.min(10, all.length), [n, setN] = useState(0), [list, setList] = useState(() => all.slice(0, max)), spare = useRef(all.slice(max)), [used, setUsed] = useState<string[]>([]), [off, setOff] = useState<number[]>([]), [hall, setHall] = useState<number[] | null>(null), q = list[n];
  const prize = (i: number) => [100, 200, 500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000][10 - max + i].toLocaleString('ru-RU'), clear = () => { setOff([]); setHall(null) };
  const half = () => { setUsed([...used, '50']); setOff(shuffle([0, 1, 2, 3].filter(i => i !== q.answer)).slice(0, 2)) };
  const ask = () => { setUsed([...used, 'hall']); const live = [0, 1, 2, 3].filter(i => !off.includes(i)), raw = live.map(i => (i === q.answer ? 2.2 : .5) + Math.random()), sum = raw.reduce((a, b) => a + b), r = [0, 0, 0, 0]; live.forEach((i, k) => { r[i] = Math.round(raw[k] / sum * 100) }); setHall(r) };
  const swap = () => { setUsed([...used, 'swap']); clear(); const s = spare.current.shift(); if (s) setList(list.map((x, i) => i === n ? s : x)) };
  return <div className="million"><div><Ask key={n + q.q} q={q} off={off} head={`${n + 1}-сұрақ. Құны: ${prize(n)}`} next={n + 1 === max ? 'Нәтиже' : 'Келесі'} then={ok => { if (!ok || n + 1 === max) done({ score: ok ? n + 1 : n, max, text: ok ? 'Миллионер атандыңыз!' : n ? `Жинағаныңыз: ${prize(n - 1)} ұпай` : 'Бірінші сұрақтан сүріндіңіз.' }); else { setN(n + 1); clear() } }}
    extra={<><div className="row helps"><button className="btn plain" disabled={used.includes('50')} onClick={half}>50 : 50</button><button className="btn plain" disabled={used.includes('hall')} onClick={ask}>Зал көмегі</button><button className="btn plain" disabled={used.includes('swap') || !spare.current.length} onClick={swap}>Сұрақ ауыстыру</button></div>{hall && <div className="hall" role="img" aria-label={hall.map((h, i) => `${'ABCD'[i]} ${h}%`).join(', ')}>{hall.map((h, i) => <div key={i}><i style={{ height: h * 1.1 + 'px' }} className={'a' + i} /><span>{'ABCD'[i]} {h}%</span></div>)}</div>}</>} /></div>
    <ol reversed className="stairs">{Array.from({ length: max }, (_, k) => max - 1 - k).map(i => <li key={i} className={i === n ? 'on' : i < n ? 'was' : ''}>{prize(i)}</li>)}</ol></div>;
}

export function Blitz({ set, done }: GameProps) {
  const { q, next } = useDeck(set.questions), [left, setLeft] = useState(60), [on, setOn] = useState(false), [hits, setHits] = useState(0), [asked, setAsked] = useState(0), [row, setRow] = useState(0), [picked, setPicked] = useState<number | null>(null);
  useEvery(1000, () => setLeft(l => l - 1), on && left > 0);
  useEffect(() => { if (on && left <= 0) done({ score: hits, max: asked, text: `60 секундта ${hits} дұрыс жауап` }) }, [left]);
  useEffect(() => { if (picked === null) return; const t = setTimeout(() => { setPicked(null); next() }, picked === q.answer ? 280 : 1100); return () => clearTimeout(t) }, [picked]);
  if (!on) return <div className="setup"><h2>60 секунд. Дайынсыз ба?</h2><p>Жауап берген бойда келесі сұрақ шығады.</p><button className="btn" onClick={() => setOn(true)}>Бастау</button></div>;
  return <div className="quiz"><div className="bar"><i style={{ width: left / 60 * 100 + '%' }} /></div><p>{left} секунд. Дұрыс: {hits}{row > 2 && `. Қатарынан ${row}!`}</p><h2>{q.q}</h2><Answers q={q} picked={picked} choose={i => { const ok = i === q.answer; beep(ok ? 'good' : 'bad'); setPicked(i); setAsked(asked + 1); setHits(hits + +ok); setRow(ok ? row + 1 : 0) }} /></div>;
}

export function Hidden({ set, done }: GameProps) {
  const list = useMemo(() => shuffle(set.questions).slice(0, 12), [set]), order = useMemo(() => shuffle(list.map((_, i) => i)), [list]), src = useMemo(() => shuffle(Object.values(ART3D))[0], []), [n, setN] = useState(0), [open, setOpen] = useState<number[]>([]), [end, setEnd] = useState(false);
  const cols = list.length > 9 ? 4 : list.length > 4 ? 3 : 2, rows = Math.ceil(list.length / cols);
  return <div className="hidden2"><div className="pic"><img src={src} alt={end ? 'Ашылған сурет' : 'Жабық сурет'} /><div style={{ gridTemplateColumns: `repeat(${cols},1fr)`, gridTemplateRows: `repeat(${rows},1fr)` }}>{Array.from({ length: cols * rows }, (_, i) => <i key={i} className={i >= list.length || open.includes(i) || end ? 'off' : ''}>{i + 1}</i>)}</div></div>
    {end ? <div className="setup"><h2>{open.length === list.length ? 'Сурет толық ашылды!' : `${list.length} бөліктің ${open.length}-і ашылды`}</h2><button className="btn" autoFocus onClick={() => done({ score: open.length, max: list.length })}>Нәтиже</button></div> : <Ask key={n} q={list[n]} head={`${n + 1} / ${list.length}. Ашылғаны: ${open.length}`} then={ok => { if (ok) setOpen([...open, order[n]]); if (n + 1 === list.length) setEnd(true); else setN(n + 1) }} />}</div>;
}

export function Whack({ set, done }: GameProps) {
  const list = useMemo(() => shuffle(set.questions).slice(0, 10), [set]), [n, setN] = useState(0), [up, setUp] = useState<Record<number, number>>({}), [hit, setHit] = useState<{ hole: number; ok: boolean } | null>(null), hits = useRef(0), q = list[n];
  const pop = () => { const holes = shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3), rest = shuffle([0, 1, 2, 3].filter(i => i !== q.answer)), o = Math.random() < .7 ? [q.answer, rest[0], rest[1]] : rest; setUp(Object.fromEntries(holes.map((h, i) => [h, o[i]]))) };
  useEffect(() => { setUp({}); const t = setTimeout(pop, 900); return () => clearTimeout(t) }, [n]);
  useEvery(2600, pop, !hit);
  const bang = (hole: number) => {
    if (hit || up[hole] === undefined) return;
    const ok = up[hole] === q.answer; if (ok) hits.current++; beep(ok ? 'good' : 'bad'); setHit({ hole, ok });
    setTimeout(() => { setHit(null); if (n + 1 === list.length) done({ score: hits.current, max: list.length }); else setN(n + 1) }, ok ? 900 : 2000);
  };
  return <div className="whack"><p className="ask">{n + 1} / {list.length}. Дұрыс: {hits.current}</p><h2>{q.q}</h2><div className="holes">{[0, 1, 2, 3, 4, 5].map(h => <button key={h} className={(up[h] !== undefined ? 'up' : '') + (hit?.hole === h ? hit.ok ? ' ok' : ' no' : '')} disabled={up[h] === undefined} aria-label={up[h] === undefined ? 'Бос ін' : q.options[up[h]]} onClick={() => bang(h)}><svg viewBox="0 0 120 100" aria-hidden="true"><defs><Skin id="fur" kind="hair" color="#c98a45" size={26} /><Skin id="earth" kind="soil" color="#b9803f" size={60} /><Skin id="turf" kind="grass" color="#86c552" size={50} /></defs><ellipse cx="60" cy="84" rx="58" ry="16" fill="url(#turf)" /><ellipse cx="60" cy="83" rx="50" ry="12" fill="#2f170b" /><g className="mole"><circle cx="32" cy="24" r="10" fill="url(#fur)" /><circle cx="88" cy="24" r="10" fill="url(#fur)" /><circle cx="32" cy="25" r="5" fill="#7a4420" /><circle cx="88" cy="25" r="5" fill="#7a4420" /><path d="M28 96V44a32 32 0 0 1 64 0v52z" fill="url(#fur)" /><path d="M44 96V80a16 14 0 0 1 32 0v16z" fill="#f0dcb4" opacity=".75" /><path d="M28 96V44a32 32 0 0 1 14-26c-8 16-8 50-4 78z" fill="#5a3010" opacity=".28" /><ellipse cx="60" cy="58" rx="19" ry="15" fill="#f6e6c6" /><circle cx="47" cy="38" r="5" fill="#17233b" /><circle cx="73" cy="38" r="5" fill="#17233b" /><circle cx="48.5" cy="36.5" r="1.7" fill="#fff" /><circle cx="74.5" cy="36.5" r="1.7" fill="#fff" /><ellipse cx="60" cy="50" rx="6" ry="4.5" fill="#17233b" /><ellipse cx="58" cy="48.7" rx="1.8" ry="1.1" fill="#fff" opacity=".7" /><path d="M56 62h8v10h-8zM60 62v10" fill="#fff" stroke="#c9b99a" strokeWidth=".8" /><path d="M42 57H26M43 61l-15 5M78 57h16M77 61l15 5" stroke="#5a3010" strokeWidth="1.2" /></g><path d="M6 84a54 14 0 0 0 108 0l4 16H2z" fill="url(#earth)" /><path d="M6 84a54 14 0 0 0 108 0" fill="none" stroke="#6b3d18" strokeWidth="2.5" /></svg><span>{up[h] === undefined ? '' : q.options[up[h]]}</span></button>)}</div>{hit && !hit.ok && <p className="ask" role="status">Дұрысы: <b>{q.options[q.answer]}</b>. {q.why}</p>}</div>;
}

const Legend = ({ options, answer }: { options: string[]; answer?: number }) => <ul className="legend">{options.map((o, i) => <li key={o} className={'a' + i + (answer === undefined ? '' : i === answer ? ' right' : ' dim')}><b>{'ABCD'[i]}</b>{o}</li>)}</ul>;
export function Snake({ set, done }: GameProps) {
  const N = 13, list = useMemo(() => shuffle(set.questions).slice(0, 10), [set]), [n, setN] = useState(0), [body, setBody] = useState([[6, 9], [6, 10], [6, 11]]), [dir, setDir] = useState(-1), turn = useRef(-1), [lives, setLives] = useState(3), [note, setNote] = useState(''), hits = useRef(0), over = useRef(false), q = list[n];
  const food = useMemo(() => { const free = shuffle(Array.from({ length: N * N }, (_, i) => [i % N, Math.floor(i / N)]).filter(([x, y]) => x > 0 && y > 0 && x < N - 1 && y < N - 1 && !body.some(b => Math.abs(b[0] - x) + Math.abs(b[1] - y) < 3))), out: number[][] = []; for (const f of free) if (out.length < 4 && out.every(o => Math.abs(o[0] - f[0]) + Math.abs(o[1] - f[1]) > 3)) out.push(f); for (const f of free) if (out.length < 4 && !out.includes(f)) out.push(f); return out }, [n]);
  const [eaten, setEaten] = useState<number[]>([]);
  const go = (d: number) => { if (over.current) return; const [x, y] = DIRS[d]; if (body[0][0] + x === body[1][0] && body[0][1] + y === body[1][1]) return; turn.current = d; if (dir < 0) setDir(d) };
  const swipe = useArrows(go);
  const finish = () => { over.current = true; setDir(-1); setTimeout(() => done({ score: hits.current, max: list.length }), 900) };
  useEvery(230, () => {
    if (over.current) return;
    const d = turn.current, head = [(body[0][0] + DIRS[d][0] + N) % N, (body[0][1] + DIRS[d][1] + N) % N], i = food.findIndex((f, k) => !eaten.includes(k) && f[0] === head[0] && f[1] === head[1]);
    if (body.slice(0, -1).some(b => b[0] === head[0] && b[1] === head[1])) { beep('bad'); setLives(lives - 1); setNote('Өзіңізге соғылдыңыз.'); setBody([[6, 9], [6, 10], [6, 11]]); turn.current = -1; setDir(-1); if (lives === 1) finish(); return }
    setBody([head, ...(i === q.answer ? body : body.slice(0, -1))]); setDir(d);
    if (i < 0) return;
    if (i === q.answer) { hits.current++; beep('good'); setNote('Дұрыс! ' + q.why); if (n + 1 === list.length) finish(); else { setEaten([]); setN(n + 1) } }
    else { beep('bad'); setEaten([...eaten, i]); setLives(lives - 1); setNote(`${'ABCD'[i]} қате.`); if (lives === 1) finish() }
  }, dir >= 0);
  return <div className="grid2"><div><p>{n + 1} / {list.length} <Lives n={lives} of={3} /></p><h2>{q.q}</h2><Legend options={q.options} /><p className="note2" role="status">{note || 'Кез келген бағытты басып бастаңыз: пернелер, сырғыту не батырмалар.'}</p><Pad go={go} /></div>
    <svg className="plot" viewBox={`0 0 ${N * 10} ${N * 10}`} {...swipe} role="img" aria-label="Жылан алаңы"><defs><Skin id="sand" kind="soil" color="#eec684" size={52} /><Skin id="skin" kind="scales" color="#2aa56c" size={13} /></defs><rect width={N * 10} height={N * 10} fill="url(#sand)" />{Array.from({ length: N * N }, (_, i) => (i % N + Math.floor(i / N)) % 2 ? null : <rect key={i} x={i % N * 10} y={Math.floor(i / N) * 10} width="10" height="10" fill="#fff" opacity=".16" />)}{food.map((f, i) => !eaten.includes(i) && <g key={i} transform={`translate(${f[0] * 10 + 5} ${f[1] * 10 + 5})`}><circle r="5.6" fill={['#c8262f', '#1466b8', '#2c7d3f', '#a85a00'][i]} /><text>{'ABCD'[i]}</text></g>)}{[['#0a3d2a', 8.6], ['url(#skin)', 7.2], ['#d8f29a', 1]].map(([c, w]) => <polyline key={c} points={(body.length > 1 ? body : [body[0], body[0]]).map(b => `${b[0] * 10 + 5},${b[1] * 10 + 5}`).join(' ')} fill="none" stroke={c as string} strokeWidth={w as number} strokeLinecap="round" strokeLinejoin="round" opacity={w === 1 ? .55 : 1} />)}<circle cx={body[0][0] * 10 + 5} cy={body[0][1] * 10 + 5} r="4.9" fill="url(#skin)" stroke="#0a3d2a" strokeWidth=".8" /><circle cx={body[0][0] * 10 + 3.4} cy={body[0][1] * 10 + 4} r="1.1" fill="#fff" /><circle cx={body[0][0] * 10 + 6.6} cy={body[0][1] * 10 + 4} r="1.4" fill="#fff" />{[3.6, 6.4].map(d => <circle key={d} cx={body[0][0] * 10 + d} cy={body[0][1] * 10 + 3.8} r=".7" fill="#111" />)}</svg></div>;
}

export function makeMaze(N: number) {
  // Corners hold the answers. They stay dead ends, otherwise the way to one could lead through another.
  const corner = (x: number, y: number) => (x === 0 || x === N - 1) && (y === 0 || y === N - 1), mid = (N * N - 1) / 2;
  // Each cell keeps which of its four sides are open.
  const open = Array.from({ length: N * N }, () => [false, false, false, false]), seen = new Set([mid]), stack = [mid];
  while (stack.length) {
    const c = stack[stack.length - 1], x = c % N, y = Math.floor(c / N), next = shuffle([0, 1, 2, 3]).find(d => { const X = x + DIRS[d][0], Y = y + DIRS[d][1]; return X >= 0 && Y >= 0 && X < N && Y < N && !corner(X, Y) && !seen.has(Y * N + X) });
    if (next === undefined) { stack.pop(); continue }
    const t = (y + DIRS[next][1]) * N + x + DIRS[next][0]; open[c][next] = true; open[t][(next + 2) % 4] = true; seen.add(t); stack.push(t);
  }
  for (const x of [0, N - 1]) for (const y of [0, N - 1]) { const side = Math.random() < .5, d = side ? x ? 3 : 1 : y ? 0 : 2; open[y * N + x][d] = true; open[(y + DIRS[d][1]) * N + x + DIRS[d][0]][(d + 2) % 4] = true }
  // A few extra doors make more than one way.
  for (let k = 0; k < N; k++) { const x = 1 + Math.floor(Math.random() * (N - 2)), y = 1 + Math.floor(Math.random() * (N - 2)), d = Math.floor(Math.random() * 4); open[y * N + x][d] = true; open[(y + DIRS[d][1]) * N + x + DIRS[d][0]][(d + 2) % 4] = true }
  return open;
}
export function Maze({ set, done }: GameProps) {
  const N = 9, list = useMemo(() => shuffle(set.questions).slice(0, 6), [set]), [n, setN] = useState(0), open = useMemo(() => makeMaze(N), [n]), [me, setMe] = useState([4, 4]), [picked, setPicked] = useState<number | null>(null), hits = useRef(0), q = list[n], ends = [[0, 0], [N - 1, 0], [0, N - 1], [N - 1, N - 1]];
  const go = (d: number) => {
    if (picked !== null || !open[me[1] * N + me[0]][d]) return;
    const to = [me[0] + DIRS[d][0], me[1] + DIRS[d][1]], i = ends.findIndex(e => e[0] === to[0] && e[1] === to[1]); setMe(to);
    if (i >= 0) { const ok = i === q.answer; if (ok) hits.current++; beep(ok ? 'good' : 'bad'); setPicked(i) }
  };
  const swipe = useArrows(go);
  return <div className="grid2"><div><p>{n + 1} / {list.length}. Дұрыс: {hits.current}</p><h2>{q.q}</h2><Legend options={q.options} answer={picked === null ? undefined : q.answer} />{picked === null ? <Pad go={go} /> : <div className="why" role="status"><p><b>{picked === q.answer ? 'Дұрыс!' : 'Қате есік.'}</b> {q.why}</p><button className="btn" autoFocus onClick={() => { if (n + 1 === list.length) done({ score: hits.current, max: list.length }); else { setN(n + 1); setMe([4, 4]); setPicked(null) } }}>{n + 1 === list.length ? 'Нәтиже' : 'Келесі'}</button></div>}</div>
    <svg className="plot maze" viewBox={`-1 -1 ${N * 10 + 2} ${N * 10 + 2}`} {...swipe} role="img" aria-label="Лабиринт"><defs><Skin id="path" kind="soil" color="#efcf95" size={48} /><Skin id="hedge" kind="leaf" color="#5fb547" size={16} /></defs><rect x="-1" y="-1" width={N * 10 + 2} height={N * 10 + 2} fill="url(#path)" />{ends.map((e, i) => <g key={i} transform={`translate(${e[0] * 10 + 5} ${e[1] * 10 + 5})`}><circle r="4" fill={['#c8262f', '#1466b8', '#2c7d3f', '#a85a00'][i]} /><text>{'ABCD'[i]}</text></g>)}{['shade', 'hedge'].map(k => <path key={k} className={k} stroke={k === 'hedge' ? 'url(#hedge)' : undefined} d={open.map((o, i) => { const x = i % N * 10, y = Math.floor(i / N) * 10; return (o[0] ? '' : `M${x} ${y}h10`) + (o[3] ? '' : `M${x} ${y}v10`) + (x === (N - 1) * 10 ? `M${x + 10} ${y}v10` : '') + (y === (N - 1) * 10 ? `M${x} ${y + 10}h10` : '') }).join('')} />)}<g className="pawn2" style={{ transform: `translate(${me[0] * 10 + 5}px,${me[1] * 10 + 5}px)` }}><circle r="3" /></g></svg></div>;
}

export function Escape({ set, done }: GameProps) {
  const LOCKS = Math.min(5, set.questions.length), { q, next, n } = useDeck(set.questions), code = useMemo(() => shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, LOCKS), [set]), up = useMemo(() => Math.random() < .5, []), [got, setGot] = useState(0), [slips, setSlips] = useState(0), [typed, setTyped] = useState<number[]>([]), [bad, setBad] = useState(false), [sec, setSec] = useState(0), [out, setOut] = useState(false);
  useEvery(1000, () => setSec(s => s + 1), !out);
  const answer = [...code].sort((a, b) => up ? a - b : b - a), clock = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  const press = (d: number) => { if (bad || out) return; const t = [...typed, d]; setTyped(t); if (t.length < LOCKS) return; if (t.join() === answer.join()) { beep('win'); setOut(true); setTimeout(() => done({ score: LOCKS, max: LOCKS + slips, text: `${clock} уақытта шықтыңыз. Қате: ${slips}` }), 1500) } else { beep('bad'); setBad(true); setSlips(slips + 1); setTimeout(() => { setBad(false); setTyped([]) }, 800) } };
  return <div className="escape"><div className="locks">{code.map((c, i) => <div key={i} className={i < got ? 'got' : ''}><svg viewBox="0 0 40 48" aria-hidden="true"><defs><Skin id="brass" kind="metal" color="#f0b93a" size={40} /><Skin id="opened" kind="metal" color="#49b566" size={40} /></defs><path d={i < got ? 'M11 22V14a9 9 0 0 1 17-4' : 'M11 22V14a9 9 0 0 1 18 0v8'} stroke="#7e8894" strokeWidth="5" /><path d={i < got ? 'M10 22V14a9 9 0 0 1 9-9' : 'M10 22V14a9 9 0 0 1 9-9'} stroke="#d9e0e6" strokeWidth="1.2" /><rect x="4" y="21" width="32" height="25" rx="5" fill={i < got ? 'url(#opened)' : 'url(#brass)'} stroke={i < got ? '#1f6a36' : '#8f6210'} strokeWidth="1.5" /><path d="M20 30v7" stroke="#2b1a08" strokeWidth="3" /><circle cx="20" cy="30" r="3.2" fill="#2b1a08" stroke="none" /></svg><b>{i < got ? c : '?'}</b></div>)}<time>{clock}</time></div>
    {got < LOCKS ? <Ask key={got + '-' + n + '-' + slips} q={q} head={`${got + 1}-құлып. Дұрыс жауап бір цифр береді.`} then={ok => { if (ok) setGot(got + 1); else setSlips(slips + 1); next() }} /> : <div className="setup"><h2>{out ? 'Есік ашылды!' : 'Соңғы есік'}</h2><p>Жиналған цифрларды {up ? 'кішісінен үлкеніне' : 'үлкенінен кішісіне'} қарай теріңіз.</p><output className={'code' + (bad ? ' wrong' : '')}>{Array.from({ length: LOCKS }, (_, i) => typed[i] ?? '_').join(' ')}</output><div className="keys">{[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => <button key={d} className="btn plain" onClick={() => press(d)}>{d}</button>)}</div></div>}</div>;
}
