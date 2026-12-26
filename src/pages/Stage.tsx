// Slides on the whole screen: the creative presentation and the plain one share this board.
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { photoUrl, toSlides } from '../export';

export type Slide = { type: string; title: string; text: string; points: string[]; note: string; image: string; photo?: string; big?: string; left?: { title: string; points: string[] }; right?: { title: string; points: string[] }; options?: string[]; answer?: number };
export type Show = { title: string; theme: string; slides: Slide[] };
export const THEMES = [['anar', 'Анар'], ['kok', 'Көк аспан'], ['orman', 'Орман'], ['kesh', 'Түнгі']];
export const src = (p?: string) => p && /^(\/|data:|https?:)/.test(p) ? p : p ? photoUrl(p.replace('photo:', '')) : '';
/** Letters shrink with the amount of text, so that nothing falls off the slide. */
const load = (s: Slide) => s.text.length + s.points.reduce((n, x) => n + x.length + 24, 0) + (s.photo ? 120 : 0);
export function SlideBox({ s, open, theme, no }: { s: Slide; open?: boolean; theme: string; no?: number }) {
  const list = (p: string[], T: 'ul' | 'ol' = 'ul') => <T>{p.map((x, i) => <li key={i}>{x}</li>)}</T>, img = s.photo && <img className="simg" src={src(s.photo)} alt="" />, n = load(s);
  return <div className={`sl s-${s.type} th-${THEMES.some(t => t[0] === theme) ? theme : 'anar'}${s.photo ? ' withimg' : ''}${no ? ' c' + no % 4 : ''}`}>{!s.photo && no ? <i className="sno" aria-hidden="true">{s.type === 'quiz' ? '?' : no}</i> : null}{img}<div className="sin" style={n > 300 ? { fontSize: Math.max(1.35, 2.7 * Math.sqrt(300 / n)).toFixed(2) + 'cqw' } : undefined}>{s.type === 'big' && <strong>{s.big}</strong>}<h2>{s.title}</h2>{s.text && <p>{s.text}</p>}{s.type === 'compare' ? <div className="vs">{[s.left!, s.right!].map((x, i) => <div key={i}><h3>{x.title}</h3>{list(x.points)}</div>)}</div> : s.type === 'quiz' ? <ol className="qz">{s.options!.map((o, i) => <li key={i} className={open ? i === s.answer ? 'yes' : 'no' : ''}><b>{'ABCD'[i]}</b>{o}</li>)}</ol> : s.points.length > 0 && list(s.points, s.type === 'steps' ? 'ol' : 'ul')}</div></div>;
}
/** The board: arrows, a tap or the space bar turn the slides; a quiz first shows its answer. */
export function Stage({ d, from, close }: { d: Show; from: number; close: () => void }) {
  const box = useRef<HTMLDivElement>(null), [at, setAt] = useState(from), [open, setOpen] = useState(false), n = d.slides.length;
  const move = (k: number) => { if (k > 0 && d.slides[at].type === 'quiz' && !open) return setOpen(true); setOpen(false); setAt(Math.max(0, Math.min(n - 1, at + k))) };
  const fn = useRef(move), end = useRef(close); fn.current = move; end.current = close;
  useEffect(() => {
    void box.current?.requestFullscreen?.().catch(() => {});
    const f = (e: KeyboardEvent) => { if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); fn.current(1) } else if (['ArrowLeft', 'PageUp'].includes(e.key)) fn.current(-1); else if (e.key === 'Escape') end.current() }, x = () => { if (!document.fullscreenElement) end.current() };
    addEventListener('keydown', f); document.addEventListener('fullscreenchange', x);
    return () => { removeEventListener('keydown', f); document.removeEventListener('fullscreenchange', x) };
  }, []);
  return <div className="stage2" ref={box}><button className="stap" aria-label="Келесі слайд" onClick={() => move(1)}><SlideBox key={at} s={d.slides[at]} theme={d.theme} open={open} no={at} /></button><nav><button aria-label="Алдыңғы" disabled={!at} onClick={() => move(-1)}>‹</button><span>{at + 1} / {n}</span><button aria-label="Келесі" disabled={at === n - 1 && (d.slides[at].type !== 'quiz' || open)} onClick={() => move(1)}>›</button><button aria-label="Жабу" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); close() }}><X size={18} /></button></nav></div>;
}
/** The plain presentation document as slides for the board and for PowerPoint. */
export const asShow = (md: string, title: string): Show => ({ title, theme: 'anar', slides: toSlides(md).map((s, i) => ({ type: i ? 'points' : 'title', title: s.title, text: i ? '' : s.lines.join('\n'), points: i ? s.lines : [], note: '', image: '', photo: s.photo && 'photo:' + s.photo })) });
