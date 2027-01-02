// Our own drawings of school topics, 560 × 560. A drawing is found by the Kazakh words of a topic; it stands in when the AI has not drawn anything.
import nature from './nature.js';
import people from './people.js';

const ALL = [...nature, ...people], whole = x => x[1].source === '.';
/** The first drawing of the subject called by one of the texts; the texts go from the most important one. */
export function find(subject, texts, used) {
  for (const t of texts) { const s = String(t || '').toLowerCase(), x = ALL.find(x => !whole(x) && x[0].includes(subject) && x[1].test(s) && !used?.has(x)); if (x) return x }
  return null;
}
/** The drawing called by the topic of a lesson or by one of its parts, or an empty string. `subject` is its number in SUBJECTS. */
export function drawing(subject, texts) { const x = find(subject, texts); return x ? x[2]() : '' }
