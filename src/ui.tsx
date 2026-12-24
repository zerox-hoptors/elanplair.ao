import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Loader2, X } from 'lucide-react';
import { SUBJECTS } from './api';

const PATCH = ['#00707f', '#ffd23e', '#d13f28', '#8fd3e6', '#1f7a4c', '#fff7df', '#17233b'];
/** «Құрақ көрпе»: a quilt of two-colour squares, the mark of the whole site. */
export function Quilt({ cols, rows, className = '', size = 40 }: { cols: number; rows: number; className?: string; size?: number }) {
  return <svg className={'quilt ' + className} viewBox={`0 0 ${cols * size} ${rows * size}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">{Array.from({ length: cols * rows }, (_, i) => {
    const c = i % cols, r = Math.floor(i / cols), k = (c * 3 + r * 5 + (c * r) % 4) % 7, x = c * size, y = r * size, s = size + .4, flip = (c + r) % 2;
    return <g key={i} transform={`translate(${x} ${y})`}><rect width={s} height={s} fill={PATCH[k]} /><path d={flip ? `M0 0H${s}V${s}z` : `M${s} 0V${s}H0z`} fill={PATCH[(k + 2 + (r % 3)) % 7]} /></g>;
  })}</svg>;
}
/** A narrow strip of the quilt. */
export const Ornament = () => <span className="ornament" aria-hidden="true" />;
export const Logo = () => <span className="logo"><img src="/icon.svg" alt="" width="34" height="34" />Elainplair-ai</span>;
export const Spin = ({ text = 'Жүктелуде…' }) => <p className="spin" role="status"><Loader2 className="turn" size={20} />{text}</p>;
export const Note = ({ children, bad }: { children: ReactNode; bad?: boolean }) => <p className={'note' + (bad ? ' bad' : '')} role={bad ? 'alert' : undefined}>{children}</p>;
/** Search text without the letters that a Russian keyboard lacks: «кмж» finds «ҚМЖ». */
const KZ: Record<string, string> = { қ: 'к', ә: 'а', ө: 'о', ү: 'у', ұ: 'у', і: 'и', ң: 'н', ғ: 'г', һ: 'х' };
export const plain = (s: string) => s.toLowerCase().replace(/[қәөүұіңғһ]/g, c => KZ[c]).trim();
/** Shows the first items of a long list; the rest open on demand. */
export function More<T>({ list, n, children }: { list: T[]; n: number; children: (part: T[]) => ReactNode }) {
  const [k, setK] = useState(n);
  return <>{children(list.slice(0, k))}{list.length > k && <button className="btn plain more1" onClick={() => setK(k + 20)}>Тағы көрсету ({list.length - k})</button>}</>;
}
export const Chips = <T extends string>({ label, value, set, items }: { label: string; value: T; set: (v: T) => void; items: readonly (readonly [T, string, number?])[] }) => <div className="chips" role="group" aria-label={label}>{items.map(([v, name, n]) => <button type="button" key={v} className="chip" aria-pressed={value === v} onClick={() => set(v)}>{name}{n !== undefined && <i>{n}</i>}</button>)}</div>;
export const Avatar = ({ name, photo, size = 40 }: { name: string; photo?: string; size?: number }) => photo ? <img className="avatar" src={photo} alt="" width={size} height={size} /> : <span className="avatar" style={{ width: size, height: size, fontSize: size * .4 }} aria-hidden="true">{name.trim()[0]?.toUpperCase() || '?'}</span>;
export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
export const Subjects = ({ value, set, all }: { value: string; set: (s: string) => void; all?: string }) => <select value={value} onChange={e => set(e.target.value)}>{all !== undefined && <option value="">{all}</option>}{SUBJECTS.map(s => <option key={s}>{s}</option>)}</select>;
export const Grades = ({ value, set }: { value: number; set: (n: number) => void }) => <select value={value} onChange={e => set(+e.target.value)}>{Array.from({ length: 11 }, (_, i) => <option key={i} value={i + 1}>{i + 1}-сынып</option>)}</select>;
export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal() }, []);
  return <dialog ref={ref} onClose={close} onMouseDown={e => { if (e.target === ref.current) ref.current?.close() }}><div className="modal"><header><h2>{title}</h2><button className="icon" aria-label="Жабу" onClick={() => ref.current?.close()}><X size={20} /></button></header>{children}</div></dialog>;
}
