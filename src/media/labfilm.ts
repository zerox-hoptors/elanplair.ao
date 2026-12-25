// Turns an experiment into an animated explanation: no extra question to the AI is needed.
import type { Scene } from './film';

export type Film = { title: string; scenes: Scene[] };
export const filmOfLab = (name: string, ask: string, tell: [string, string, string][]): Film => ({ title: name, scenes: [{ title: name, say: ask, show: [ask], icons: ['🔬', '❓'] }, ...tell.map(([title, say, icon]) => ({ title, say, show: [say], icons: [icon] })), { title: 'Енді өзің байқап көр', say: 'Сырғытпаларды жылжытып, тәжірибені өз қолыңмен жаса.', show: ['Сырғытпаны жылжыт', 'Өлшемді жаз', 'Қорытынды жаса'], icons: ['🧪', '✨'] }] });
