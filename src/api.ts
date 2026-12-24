import { createContext, useContext, useEffect, useState } from 'react';

export type User = { id: string; email: string; name: string; role: 'admin' | 'teacher' | 'student'; school: string; subject: string; photo: string };
export type Material = { id: string; title: string; grade: number; subject: string; kind: string; content: string; published: 0 | 1 | 2; created: number; author?: string; mine?: number };
export type Status = { db: boolean; ai: boolean; admin: boolean };

export async function call<T = { ok: true }>(method: string, path: string, body?: unknown, limit = 0): Promise<T> {
  let r: Response;
  try { r = await fetch('/api/' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, signal: limit ? AbortSignal.timeout(limit) : undefined }) }
  catch { throw Error('Интернет байланысы жоқ. Қосылымды тексеріңіз.') }
  const d = await r.json().catch(() => null);
  if (!r.ok) throw Error(d?.error || (r.status === 504 ? 'ЖИ жауабы тым ұзаққа созылды. Қайталап көріңіз.' : 'Сервер жауап бермеді. Қайталап көріңіз.'));
  return d as T;
}
export const SUBJECTS = ['Қазақ тілі', 'Қазақ әдебиеті', 'Орыс тілі', 'Ағылшын тілі', 'Математика', 'Алгебра', 'Геометрия', 'Информатика', 'Қазақстан тарихы', 'Дүниежүзі тарихы', 'География', 'Биология', 'Химия', 'Физика', 'Жаратылыстану', 'Көркем еңбек'];
export const GAME = 'Ойын жинағы';
const MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
// Browsers often ship without Kazakh month names, so they are listed here.
export const date = (t: number) => { const d = new Date(Number(t)); return `${d.getFullYear()} ж. ${d.getDate()} ${MONTHS[d.getMonth()]}` };

export const App = createContext<{ user: User | null; status: Status; reload: () => Promise<void>; toast: (s: string, bad?: boolean) => void }>(null!);
export const useApp = () => useContext(App);
export const go = (p: string) => { location.hash = '#/' + p };
export function useRoute() {
  const read = () => location.hash.replace(/^#\/?/, '').split('/');
  const [r, set] = useState(read);
  useEffect(() => { const f = () => { set(read()); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, []);
  return r;
}
/** Loads data; `reload` refetches. */
export function useLoad<T>(path: string) {
  const [data, set] = useState<T | null>(null), [error, fail] = useState(''), [n, again] = useState(0);
  useEffect(() => { let on = true; call<T>('GET', path).then(d => { if (on) { set(d); fail('') } }, e => { if (on) fail(e.message) }); return () => { on = false } }, [path, n]);
  return { data, error, reload: () => again(x => x + 1) };
}
/** Scales a photo down in the browser before it is sent. */
export async function shrink(file: Blob, max: number, quality = .85) {
  let img: ImageBitmap | HTMLImageElement;
  // Browsers cannot make a bitmap straight from a vector picture.
  try { if (/svg/.test(file.type)) { const url = URL.createObjectURL(file); img = new Image(); img.src = url; await img.decode().finally(() => URL.revokeObjectURL(url)) } else img = await createImageBitmap(file) } catch { throw Error('Бұл файл фото емес не пішімі қолдау таппады.') }
  const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}
