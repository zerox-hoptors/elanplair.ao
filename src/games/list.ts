import type { GameSet } from '../bank';
export type Mode = { id: string; name: string; text: string; is3d?: boolean; uses: 'questions' | 'pairs' };
export const MODES: Mode[] = [
  { id: 'race', name: 'Атпен жарыс', text: 'Дұрыс жауап атты алға шаптырады. Жалғыз не 2–4 топпен.', is3d: true, uses: 'questions' },
  { id: 'eagle', name: 'Қыран', text: 'Бүркітпен ұшып, дұрыс жауап жазылған шеңберден өтіңіз.', is3d: true, uses: 'questions' },
  { id: 'asyk', name: 'Асық ату', text: 'Сақаны көздеп, дұрыс жауаптың асығын атып түсіріңіз.', is3d: true, uses: 'questions' },
  { id: 'archery', name: 'Жамбы ату', text: 'Тербелген жамбылардың ішінен дұрысын садақпен атыңыз.', is3d: true, uses: 'questions' },
  { id: 'match', name: 'Сәйкестендіру', text: 'Ұғымды анықтамасымен жұптаңыз.', uses: 'pairs' },
  { id: 'memory', name: 'Жұбын тап', text: 'Жабық карталардан сәйкес жұпты есте сақтап табыңыз.', uses: 'pairs' },
  { id: 'quiz', name: 'Викторина', text: 'Әр сұраққа 20 секунд. Жылдам жауапқа көп ұпай.', uses: 'questions' },
  { id: 'teams', name: 'Ұпай алаңы', text: 'Топтар ұпайы әртүрлі сұрақтарды кезекпен таңдайды.', uses: 'questions' },
  { id: 'truth', name: 'Рас па, жалған ба?', text: 'Берілген жауаптың дұрыс-бұрысын тез шешіңіз.', uses: 'questions' },
  { id: 'word', name: 'Сөз құра', text: 'Шашылған әріптерден анықтамаға сай ұғымды құраңыз.', uses: 'pairs' },
  { id: 'search', name: 'Сөз ізде', text: 'Әріп торынан жасырын ұғымдарды табыңыз.', uses: 'pairs' },
];
/** One-word terms that letter games can use, with their clue. */
export function wordsOf(set: GameSet, max = 12) {
  const ok = (s: string) => /^[\p{L}]+$/u.test(s) && s.length >= 3 && s.length <= max, seen = new Set<string>();
  return set.pairs.flatMap(([a, b]) => ok(a) ? [{ word: a.toUpperCase(), clue: b }] : ok(b) ? [{ word: b.toUpperCase(), clue: a }] : []).filter(w => !seen.has(w.word) && seen.add(w.word));
}
let ctx: AudioContext | null = null;
export const sound = { on: localStorage.getItem('sound') !== '0' };
export function beep(kind: 'good' | 'bad' | 'win') {
  if (!sound.on) return;
  try {
    ctx ??= new AudioContext();
    const notes = kind === 'good' ? [660, 880] : kind === 'bad' ? [220, 165] : [523, 659, 784, 1047];
    notes.forEach((f, i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * .11;
      o.type = kind === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .22);
      o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + .24);
    });
  } catch { /* sound is optional */ }
}
