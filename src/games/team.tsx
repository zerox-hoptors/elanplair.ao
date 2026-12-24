// Games for two to four teams at one screen.
import { useEffect, useRef, useState } from 'react';
import type { GameProps } from './flat';
import { Ask, best, Score, TEAM, TeamCount, useDeck, useEvery } from './ask';
import { beep } from './list';

export function Tug({ set, done }: GameProps) {
  const [pos, setPos] = useState(0), NEED = 5, over = Math.abs(pos) >= NEED;
  useEffect(() => { if (!over) return; const t = setTimeout(() => done({ score: 1, max: 0, text: `Жеңімпаз: ${TEAM[pos < 0 ? 0 : 1]} топ` }), 1600); return () => clearTimeout(t) }, [over]);
  const man = (x: number, c: string, flip: number) => <g key={x} transform={`translate(${x} 0) scale(${flip} 1)`} stroke={c} strokeWidth="7" strokeLinecap="round" fill="none"><circle cx="-6" cy="30" r="9" fill={c} stroke="none" /><path d="M-4 44L-14 72M-14 72l16 12-4 20M-14 72l-14 14 6 18M-5 48l22 8" /></g>;
  return <div className="tug"><svg viewBox="0 0 800 120" role="img" aria-label={`Арқан ${pos < 0 ? 'қызыл' : pos > 0 ? 'көк' : 'ортада'} жақта`}><path d="M400 8v104" stroke="#d99100" strokeWidth="3" strokeDasharray="7 7" /><path d={`M${400 - NEED * 34} 90v22M${400 + NEED * 34} 90v22`} stroke="#50617a" strokeWidth="5" /><g className="rope" style={{ transform: `translateX(${pos * 34}px)` }}><path d="M120 56H680" stroke="#8a4b22" strokeWidth="6" /><path d="M400 48v26l10 10-10 8-10-8 10-10" fill="#ffd23e" stroke="#ffd23e" strokeWidth="6" />{[110, 160, 210].map(x => man(x, '#c8262f', 1))}{[690, 640, 590].map(x => man(x, '#1466b8', -1))}</g></svg>
    <div className="sides"><Side set={set} name={TEAM[0]} stop={over} pull={() => setPos(p => p - 1)} /><Side set={set} name={TEAM[1]} stop={over} pull={() => setPos(p => p + 1)} /></div></div>;
}
function Side({ set, name, pull, stop }: { set: GameProps['set']; name: string; pull: () => void; stop: boolean }) {
  const { q, next } = useDeck(set.questions), [picked, setPicked] = useState<number | null>(null);
  useEffect(() => { if (picked === null) return; const t = setTimeout(() => { setPicked(null); next() }, picked === q.answer ? 500 : 2200); return () => clearTimeout(t) }, [picked]);
  return <section className={name === TEAM[0] ? 's0' : 's1'}><h3>{name} топ</h3><p>{q.q}</p>{q.options.map((o, i) => <button key={o} disabled={stop || picked !== null} className={picked === null ? '' : i === q.answer ? 'right' : i === picked ? 'wrong' : ''} onClick={() => { setPicked(i); if (i === q.answer) { beep('good'); pull() } else beep('bad') }}>{o}</button>)}</section>;
}

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export function Xo({ set, done }: GameProps) {
  const [cells, setCells] = useState<(number | null)[]>(Array(9).fill(null)), [turn, setTurn] = useState(0), [cur, setCur] = useState<number | null>(null), { q, next } = useDeck(set.questions);
  const win = (c: typeof cells) => LINES.find(l => c[l[0]] !== null && l.every(i => c[i] === c[l[0]])), line = win(cells);
  const then = (ok: boolean) => {
    const c = ok ? cells.map((x, i) => i === cur ? turn : x) : cells;
    setCells(c); setCur(null); next(); setTurn(1 - turn);
    if (win(c)) setTimeout(() => done({ score: 1, max: 0, text: `Жеңімпаз: ${TEAM[turn]} топ` }), 1300); else if (c.every(x => x !== null)) setTimeout(() => done({ score: 1, max: 0, text: 'Тең түсті' }), 900);
  };
  return <div className="teams"><Score pts={[0, 1].map(t => cells.filter(c => c === t).length)} turn={turn} />{cur !== null ? <Ask q={q} head={`${TEAM[turn]} топ жауап береді`} then={then} next="Тақтаға қайту" /> : <><p className="ask">{line ? 'Үш қатар жиналды!' : <>Кезек: <b>{TEAM[turn]} топ</b>. Ұяшық таңдаңыз. Қате жауапта ұяшық бос қалады.</>}</p><div className="xo">{cells.map((c, i) => <button key={i} aria-label={`${i + 1}-ұяшық` + (c === null ? '' : `, ${TEAM[c]} топ`)} disabled={c !== null || Boolean(line)} className={(c === null ? '' : 't' + c) + (line?.includes(i) ? ' win' : '')} onClick={() => setCur(i)}>{c !== null && <svg viewBox="0 0 40 40"><path d={c ? 'M20 8a12 12 0 1 0 .1 0' : 'M9 9l22 22M31 9L9 31'} /></svg>}</button>)}</div></>}</div>;
}

const W = 6, CELLS = 30, JUMP: Record<number, number> = { 3: 14, 8: 19, 16: 27, 13: 4, 21: 9, 28: 17 };
const at = (n: number) => { const r = Math.floor((n - 1) / W), k = (n - 1) % W; return [(r % 2 ? W - 1 - k : k) * 100 + 50, (CELLS / W - 1 - r) * 100 + 50] };
export function Ladders({ set, done }: GameProps) {
  const [teams, setTeams] = useState(0), [pos, setPos] = useState<number[]>([]), [turn, setTurn] = useState(0), [stage, setStage] = useState<'ask' | 'roll' | 'move'>('ask'), [die, setDie] = useState(0), { q, n, next } = useDeck(set.questions), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, []);
  if (!teams) return <TeamCount text="Дұрыс жауап берген топ сүйек тастайды. Баспалдақ жоғары шығарады, жылан төмен түсіреді." set={n => { setTeams(n); setPos(Array(n).fill(1)) }} />;
  const pass = () => { next(); setTurn((turn + 1) % teams); setStage('ask') };
  const roll = () => {
    const d = 1 + Math.floor(Math.random() * 6), to = Math.min(CELLS, pos[turn] + d), put = (v: number) => setPos(p => p.map((x, i) => i === turn ? v : x));
    setDie(d); setStage('move'); put(to); beep('good');
    const later = (f: () => void, ms: number) => setTimeout(() => alive.current && f(), ms), end = JUMP[to];
    if (end) later(() => { put(end); beep(end > to ? 'good' : 'bad') }, 900);
    later(() => to === CELLS ? done({ score: 1, max: 0, text: `Жеңімпаз: ${TEAM[turn]} топ` }) : pass(), end ? 1900 : 1200);
  };
  return <div className="ladders"><div className="lboard"><svg viewBox={`0 0 ${W * 100} ${CELLS / W * 100}`} role="img" aria-label="Ойын тақтасы">{Array.from({ length: CELLS }, (_, i) => { const [x, y] = at(i + 1); return <g key={i}><rect x={x - 47} y={y - 47} width="94" height="94" rx="10" fill={i === CELLS - 1 ? '#ffd23e' : i % 2 ? '#d8eef0' : '#eef7f7'} /><text x={x - 38} y={y - 20}>{i + 1}</text></g> })}
    {Object.entries(JUMP).map(([a, b]) => { const [x, y] = at(+a), [X, Y] = at(b), up = b > +a, L = Math.hypot(X - x, Y - y), nx = (Y - y) / L * 11, ny = -(X - x) / L * 11; return up ? <g key={a} stroke="#a85a00" strokeWidth="7" strokeLinecap="round"><path d={`M${x + nx} ${y + ny}L${X + nx} ${Y + ny}M${x - nx} ${y - ny}L${X - nx} ${Y - ny}`} />{Array.from({ length: Math.floor(L / 26) }, (_, i) => { const u = (i + .7) / Math.floor(L / 26 + .4), cx = x + (X - x) * u, cy = y + (Y - y) * u; return <path key={i} strokeWidth="5" d={`M${cx + nx} ${cy + ny}L${cx - nx} ${cy - ny}`} /> })}</g> : <g key={a}><path d={`M${x} ${y}C${x + nx * 6} ${y + ny * 6 + 40} ${X - nx * 6} ${Y - ny * 6 - 40} ${X} ${Y}`} fill="none" stroke="#2c7d3f" strokeWidth="15" strokeLinecap="round" /><circle cx={x} cy={y} r="14" fill="#2c7d3f" /><circle cx={x - 5} cy={y - 4} r="3" fill="#fff" /><circle cx={x + 5} cy={y - 4} r="3" fill="#fff" /></g> })}
    {pos.map((p, i) => { const [x, y] = at(p); return <g key={i} className="pawn" style={{ transform: `translate(${x - 20 + i % 2 * 40}px,${y - 6 + (i >> 1) * 28}px)` }}><path d="M-12 20h24L6-2h-12z" fill={['#c8262f', '#1466b8', '#2c7d3f', '#e0a000'][i]} stroke="#fff" strokeWidth="3" /><circle cy="-10" r="11" fill={['#c8262f', '#1466b8', '#2c7d3f', '#e0a000'][i]} stroke="#fff" strokeWidth="3" /></g> })}</svg></div>
    <div><Score pts={pos} turn={turn} />{stage === 'ask' ? <Ask key={n + '-' + turn} q={q} then={ok => ok ? setStage('roll') : pass()} /> : <div className="setup">{stage === 'roll' ? <><h2>{TEAM[turn]} топ, сүйек тастаңыз!</h2><button className="btn" autoFocus onClick={roll}>Тастау</button></> : <><Die n={die} /><p>{die} қадам</p></>}</div>}</div></div>;
}
const Die = ({ n }: { n: number }) => <svg className="die" viewBox="0 0 60 60" aria-hidden="true"><rect x="3" y="3" width="54" height="54" rx="12" />{[[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][n].map(i => <circle key={i} cx={16 + i % 3 * 14} cy={16 + Math.floor(i / 3) * 14} r="5" />)}</svg>;

const SECT = [100, 300, 200, 500, 100, 400, 200, 1000], SC = ['#00707f', '#1466b8', '#2c7d3f', '#c8262f', '#a85a00', '#0f4f8f', '#1f5e2e', '#17233b'];
export function Wheel({ set, done }: GameProps) {
  const [teams, setTeams] = useState(0), [pts, setPts] = useState<number[]>([]), [turn, setTurn] = useState(0), [round, setRound] = useState(0), [angle, setAngle] = useState(0), [stage, setStage] = useState<'spin' | 'turning' | 'ask'>('spin'), [bet, setBet] = useState(0), { q, next } = useDeck(set.questions), timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!teams) return <TeamCount text="Әр топ үш реттен айналдырады. Дұрыс жауап дөңгелек көрсеткен ұпайды береді." set={n => { setTeams(n); setPts(Array(n).fill(0)) }} />;
  const spin = () => { const k = Math.floor(Math.random() * 8), full = Math.ceil(angle / 360) * 360; setBet(SECT[k]); setStage('turning'); setAngle(full + 1440 - k * 45 - 22.5 + (Math.random() - .5) * 30); timer.current = window.setTimeout(() => setStage('ask'), 3300) };
  const then = (ok: boolean) => { const p = pts.map((x, i) => i === turn && ok ? x + bet : x); setPts(p); next(); if (round + 1 === teams * 3) done({ score: 1, max: 0, text: `${best(p)} (${Math.max(...p)} ұпай)` }); else { setRound(round + 1); setTurn((turn + 1) % teams); setStage('spin') } };
  return <div className="teams"><Score pts={pts} turn={turn} />{stage === 'ask' ? <Ask q={q} head={`${TEAM[turn]} топ: ${bet} ұпай`} then={then} /> : <div className="wheel"><svg viewBox="-104 -112 208 216" role="img" aria-label="Бақыт дөңгелегі"><g className="disc" style={{ transform: `rotate(${angle}deg)` }}>{SECT.map((v, i) => { const a = (i * 45 - 90) * Math.PI / 180, b = a + Math.PI / 4; return <g key={i}><path d={`M0 0L${100 * Math.cos(a)} ${100 * Math.sin(a)}A100 100 0 0 1 ${100 * Math.cos(b)} ${100 * Math.sin(b)}z`} fill={SC[i]} stroke="#fff" strokeWidth="2" /><text transform={`rotate(${i * 45 + 22.5}) translate(0 -66)`}>{v}</text></g> })}</g><circle r="13" fill="#ffd23e" /><path d="M-11-110h22L0-88z" fill="#ffd23e" stroke="#17233b" strokeWidth="2" /></svg><button className="btn" disabled={stage === 'turning'} onClick={spin}>{stage === 'turning' ? 'Айналуда…' : `${TEAM[turn]} топ айналдырады`}</button></div>}</div>;
}

export function Bomb({ set, done }: GameProps) {
  const [teams, setTeams] = useState(0), [lives, setLives] = useState<number[]>([]), [turn, setTurn] = useState(0), [stage, setStage] = useState<'on' | 'boom'>('on'), [beat, setBeat] = useState(0), { q, n, next } = useDeck(set.questions), [wrong, setWrong] = useState<number[]>([]), left = useRef(0);
  const arm = () => { left.current = 25 + Math.random() * 25 };
  useEvery(500, () => {
    left.current -= .5; setBeat(b => b + 1);
    if (left.current <= 0) { beep('bad'); setLives(l => l.map((x, i) => i === turn ? x - 1 : x)); setStage('boom') }
  }, teams > 0 && stage === 'on');
  useEffect(() => { setWrong([]) }, [q]);
  if (!teams) return <TeamCount text="Бомба қашан жарыларын ешкім білмейді. Дұрыс жауап берсеңіз, ол келесі топқа өтеді. Әр топта 2 жан бар." set={k => { arm(); setTeams(k); setLives(Array(k).fill(2)) }} />;
  const alive = lives.filter(l => l > 0).length, after = (t: number) => { for (let i = 1; i <= teams; i++) { const k = (t + i) % teams; if (lives[k] > 0) return k } return t };
  const go = () => { if (alive === 1) done({ score: 1, max: 0, text: `Жеңімпаз: ${TEAM[lives.findIndex(l => l > 0)]} топ` }); else { arm(); setTurn(after(turn)); next(); setStage('on') } };
  return <div className="teams"><Score pts={lives.map(l => l > 0 ? '●'.repeat(l) : 'шықты')} turn={turn} />{stage === 'boom' ? <div className="setup"><svg className="boom" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4l10 22 22-14-6 25 22 7-20 13 12 22-24-3-4 21-15-18-18 17 1-25-25 2 16-19L4 40l25-4-6-25 21 14z" /></svg><h2>Бомба {TEAM[turn].toLowerCase()} топта жарылды!</h2><button className="btn" autoFocus onClick={go}>{alive === 1 ? 'Нәтиже' : 'Жалғастыру'}</button></div>
    : <div className="quiz"><svg className={'fuse' + (beat % 2 ? ' tick' : '')} viewBox="0 0 100 100" aria-hidden="true"><circle cx="46" cy="60" r="33" /><path d="M66 32l9-10c5-6 12-2 14 4" /><circle className="spark" cx="90" cy="28" r="6" /></svg><p>Бомба: <b>{TEAM[turn]} топта</b>. Қателессеңіз, қайта таңдайсыз.</p><h2>{q.q}</h2><div className="answers">{q.options.map((o, i) => <button key={n + o} disabled={wrong.includes(i)} className={'a' + i + (wrong.includes(i) ? ' wrong' : '')} onClick={() => { if (i === q.answer) { beep('good'); setTurn(after(turn)); next() } else { beep('bad'); left.current -= 3; setWrong([...wrong, i]) } }}><b>{'ABCD'[i]}</b>{o}</button>)}</div></div>}</div>;
}
