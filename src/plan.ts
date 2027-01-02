// A ҚМЖ on the screen, on paper and in Word. The form itself is in shared/lesson.js.
import { artOf, cleanPlan, packPlan, planHtml, planIn, type Block, type Run } from '../shared/lesson.js';
import { call, SUBJECTS } from './api';
import { fileName, loadPhoto, photoUrl } from './export';
import css from './plan.css?raw';
import './plan.css';

const PARTS = /^(P|H[1-6]|DIV|TABLE|HR|IMG|UL|OL|LI)$/;
/** The blocks of the page after the teacher has written in it. */
export function readPlan(root: HTMLElement): Block[] {
  const words = (n: Node, o: Omit<Run, 't'>, out: Run[]) => {
    if (n.nodeType === 3) { const t = (n.textContent || '').replace(/\u00a0/g, ' '), last = out.at(-1); if (!t) return; if (last && last.b === o.b && last.i === o.i && last.c === o.c && last.big === o.big) last.t += t; else out.push({ t, ...o }); return }
    if (n.nodeName === 'BR') return void out.push({ t: '\n', ...o }); if (n.nodeType !== 1) return;
    const e = n as HTMLElement, c = (['blue', 'green', 'grey'] as const).find(x => e.classList.contains(x));
    const now = { ...o, ...(/^(B|STRONG)$/.test(e.nodeName) ? { b: 1 as const } : {}), ...(/^(I|EM)$/.test(e.nodeName) ? { i: 1 as const } : {}), ...(c ? { c } : {}), ...(e.classList.contains('lg') ? { big: 1 as const } : {}) };
    e.childNodes.forEach(x => words(x, now, out));
  };
  // A line break at the very end only holds the cursor.
  const para = (nodes: Node[], e?: HTMLElement): Block => { const runs: Run[] = []; nodes.forEach(x => words(x, {}, runs)); const last = runs.at(-1); if (last?.t.endsWith('\n')) last.t = last.t.slice(0, -1); const on = (k: string) => e?.classList.contains(k), h = e && /^H([23])$/.exec(e.nodeName); return { k: 'p', runs: runs.filter(x => x.t), ...(h ? { h: (+h[1] - 1) as 1 | 2 } : {}), ...(on('mid') ? { center: 1 } : {}), ...(on('end') ? { right: 1 } : {}), ...(on('key') ? { key: 1 } : {}) } };
  const inside = (root: Node): Block[] => {
    const out: Block[] = []; let loose: Node[] = [];
    const close = () => { if (loose.some(x => x.nodeName === 'BR' || x.textContent?.trim())) out.push(para(loose)); loose = [] };
    for (const n of root.childNodes) {
      if (n.nodeType !== 1 || !PARTS.test(n.nodeName)) { loose.push(n); continue }
      close(); const e = n as HTMLElement, last = out.at(-1);
      if (e.nodeName === 'HR') out.push({ k: 'page' });
      else if (e.nodeName === 'IMG') { if (e.dataset.id) out.push({ k: 'img', id: e.dataset.id }) }
      else if (e.dataset.art) { try { out.push(JSON.parse(e.dataset.art)) } catch { /* not ours */ } }
      else if (e.classList.contains('t-rule')) { if (last?.k === 'rule') last.n++; else out.push({ k: 'rule', n: 1 }) }
      else if (e instanceof HTMLTableElement) out.push({ k: 'table', kind: e.className.replace('t-', '') as 'info', widths: (e.dataset.w || '').split(',').map(Number), rows: [...e.rows].map(row => [...row.cells].map(c => c.colSpan > 1 ? { span: c.colSpan, blocks: inside(c) } : inside(c))) });
      else if ([...e.children].some(x => PARTS.test(x.nodeName))) out.push(...inside(e)); else out.push(para([...e.childNodes], e));
    }
    close(); return out;
  };
  return cleanPlan(inside(root));
}

/** Draws the picture of the lesson for the whole topic and puts it into the plan. The AI draws the parts of the topic; when it cannot, our own drawing of the topic is taken, if there is one. A plan without a picture is still a plan. */
export async function paintPlan(content: string, subject: string, grade: number, again = false) {
  const plan = planIn(content), art = plan && artOf(plan); if (!art || (art.id && !again)) return content;
  let svg = '';
  try { svg = (await call<{ image: string }>('POST', 'image', { topic: art.topic, subject, grade, heads: art.heads, scenes: art.scenes, piece: true })).image } catch (e) { console.warn('Picture failed', (e as Error).message); if (again) throw e }
  if (!svg && art.lang === 'kk') { const x = (await import('../shared/scene/index.js')).drawing(SUBJECTS.indexOf(subject), [art.topic, ...art.heads]); if (x) svg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="560" height="560" viewBox="0 0 560 560" font-family="Arial, sans-serif">${x}</svg>`) }
  if (!svg) return content;
  try {
    const img = new Image(), c = document.createElement('canvas'), x = c.getContext('2d')!; img.src = svg; await img.decode();
    c.width = img.naturalWidth; c.height = img.naturalHeight; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0);
    art.id = (await call<{ id: string }>('POST', 'photos', { data: c.toDataURL('image/jpeg', .88), name: 'ҚМЖ суреті. ' + art.topic.slice(0, 150) })).id;
  } catch (e) { console.warn('Picture not kept', (e as Error).message); if (again) throw e }
  return packPlan(plan);
}

/** Opens the print window at once, so the browser does not take it for an advertisement. */
export function printPlan(plan: Block[], title: string) {
  const win = window.open('', '_blank'); if (!win) return false;
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  win.document.write(`<!doctype html><html><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:A4;margin:14mm 8mm}body{margin:0}${css}.plan{padding:0 1px;line-height:1.18}.plan hr{border:0;margin:0;break-after:page}</style><body><div class="plan">${planHtml(plan, { photo: id => location.origin + photoUrl(id) })}</div></body></html>`);
  win.document.close();
  void Promise.all([...win.document.images].filter(i => !i.complete).map(i => new Promise(y => { i.onload = i.onerror = y }))).then(() => setTimeout(() => win.print(), 250)); return true;
}

const COLOR = { blue: '1E3A8A', green: '15803D', grey: '374151' };
export async function planDocx(plan: Block[], title: string) {
  const d = await import('docx'), font = 'Times New Roman', line = { style: d.BorderStyle.SINGLE, size: 4, color: '000000' }, borders = { top: line, bottom: line, left: line, right: line }, A = d.AlignmentType;
  type Child = InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>;
  const ids = new Set<string>(), seek = (x: Block[]) => { for (const b of x) if (b.k === 'img' || b.k === 'art') { if (b.id) ids.add(b.id) } else if (b.k === 'table') for (const row of b.rows) for (const c of row) seek('blocks' in c ? c.blocks : c) }; seek(plan);
  const pics = new Map(await Promise.all([...ids].map(async id => [id, await loadPhoto(id).catch(() => null)] as const)));
  const run = (r: Run, size: number) => r.t.split('\n').map((text, i) => new d.TextRun({ text, break: i ? 1 : undefined, font, bold: Boolean(r.b), italics: Boolean(r.i), color: r.c ? COLOR[r.c] : undefined, size: r.big ? Math.max(size, 24) + (size < 24 ? 0 : 3) : size }));
  const turn = (blocks: Block[], size: number, inside = false, keep = false): Child[] => blocks.flatMap((b, at): Child[] => {
    if (b.k === 'page') return [];
    if (b.k === 'p') return [new d.Paragraph({ heading: b.h === 1 ? d.HeadingLevel.HEADING_1 : b.h ? d.HeadingLevel.HEADING_2 : undefined, pageBreakBefore: blocks[at - 1]?.k === 'page', keepNext: Boolean(b.h) || keep, alignment: b.center ? A.CENTER : b.right ? A.RIGHT : undefined, indent: b.key ? { left: 100 } : undefined, spacing: { before: b.h ? 140 : !inside && blocks[at - 1]?.k === 'table' ? 120 : 0, after: b.h ? 100 : inside ? 50 : 60 }, children: b.runs.flatMap(r => run(r, size)) })];
    if (b.k === 'img' || b.k === 'art') { const x = pics.get(b.id); if (!x) return []; const k = Math.min((inside ? 330 : 420) / x.w, 320 / x.h, 1); return [new d.Paragraph({ alignment: A.CENTER, pageBreakBefore: blocks[at - 1]?.k === 'page', spacing: { before: 60, after: 80 }, children: [new d.ImageRun({ type: 'jpg', data: x.data, transformation: { width: Math.round(x.w * k), height: Math.round(x.h * k) } })] })] }
    if (b.k === 'rule') return Array.from({ length: b.n }, () => new d.Paragraph({ border: { bottom: { style: d.BorderStyle.SINGLE, size: 4, color: '555555', space: 1 }, between: { style: d.BorderStyle.SINGLE, size: 4, color: '555555', space: 1 } }, spacing: { before: 0, after: 0, line: 440, lineRule: d.LineRuleType.EXACT }, children: [new d.TextRun({ text: ' ', font, size: 20 })] }));
    return [new d.Table({
      width: { size: b.widths.reduce((a, c) => a + c), type: d.WidthType.DXA }, columnWidths: b.widths, layout: d.TableLayoutType.FIXED, rows: b.rows.map((row, y) => {
        let x = 0;
        return new d.TableRow({
          tableHeader: b.kind === 'course' && !y, cantSplit: b.kind !== 'course' || !y, height: b.kind === 'sheet' && y ? { value: 560, rule: d.HeightRule.ATLEAST } : undefined, children: row.map((c, i) => {
            const span = 'span' in c ? c.span : 1, w = b.widths.slice(x, x + span).reduce((a, q) => a + q, 0); x += span;
            // The marks stay on one page together with their heading. Word wants a paragraph at the end of every cell.
            const inner = turn('blocks' in c ? c.blocks : c, b.kind === 'inner' ? 20 : b.kind === 'course' ? i === 1 && y ? 24 : 21 : 24, true, b.kind === 'marks' && y < b.rows.length - 1);
            if (!inner.length || inner.at(-1) instanceof d.Table) inner.push(new d.Paragraph({ children: [] }));
            return new d.TableCell({ borders, columnSpan: span > 1 ? span : undefined, width: { size: w, type: d.WidthType.DXA }, margins: { top: 50, bottom: 50, left: b.kind === 'inner' ? 70 : 90, right: b.kind === 'inner' ? 70 : 90 }, children: inner });
          }),
        });
      }),
    }), new d.Paragraph({ spacing: { before: 0, after: 0, line: inside ? 120 : 80, lineRule: d.LineRuleType.EXACT }, children: [] })];
  });
  return d.Packer.toBlob(new d.Document({ creator: 'Elainplair-ai', title: fileName(title), sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 850, bottom: 850, left: 283, right: 283 } } }, children: turn(plan, 24) }] }));
}
