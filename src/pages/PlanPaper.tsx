import { useEffect, useRef } from 'react';
import { planHtml, type Block } from '../../shared/lesson.js';
import { photoUrl } from '../export';
import { readPlan } from '../plan';

/** The plan as it is printed. Every cell is written in by itself, so the form stays whole. */
export function PlanPaper({ plan, off, save }: { plan: Block[]; off: boolean; save: (b: Block[]) => void }) {
  const box = useRef<HTMLDivElement>(null), own = useRef<Block[] | null>(null);
  // What was typed here is already on the page; drawing it again would lose the cursor.
  useEffect(() => { if (box.current && own.current !== plan) box.current.innerHTML = planHtml(plan, { photo: photoUrl, edit: !off }) }, [plan, off]);
  return <div ref={box} className="plan" onInput={() => { own.current = readPlan(box.current!); save(own.current) }}
    onPaste={e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')) }} onDrop={e => e.preventDefault()} />;
}
