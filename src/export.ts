// Markdown → on-screen editor, Word (.docx), print and PowerPoint. One parser keeps them identical.
import { planIn } from '../shared/lesson.js';
export type Block =
  | { t: 'h'; level: number; text: string }
  | { t: 'p'; text: string }
  /** Room for a written answer: ruled lines, an empty box, and the start of a new page. */
  | { t: 'lines'; n: number } | { t: 'box'; n: number } | { t: 'page'; n: number }
  | { t: 'img'; id: string; text: string }
  | { t: 'table'; head: boolean; rows: string[][] };

export function parseBlocks(md: string): Block[] {
  const lines = md.replace(/\r/g, '').split('\n'), out: Block[] = [];
  const isRow = (s: string) => s.startsWith('|') && s.endsWith('|') && s.length > 1;
  for (let i = 0; i < lines.length; i++) {
    const s = lines[i].trim();
    if (!s || /^(-{3,}|\*{3,})$/.test(s)) continue;
    if (isRow(s)) {
      let rows: string[][] = [];
      for (; i < lines.length && isRow(lines[i].trim()); i++) {
        const c = lines[i].trim().slice(1, -1).split('|').map(x => x.trim().replace(/<br\s*\/?>/gi, '\n'));
        if (!c.every(x => /^:?-{3,}:?$/.test(x))) rows.push(c);
      }
      i--;
      const n = Math.max(0, ...rows.map(r => r.length));
      rows = rows.map(r => [...r, ...Array(n - r.length).fill('')]);
      const head = Boolean(rows[0]?.some(Boolean));
      if (!head) rows = rows.slice(1);
      if (rows.length) out.push({ t: 'table', head, rows });
      continue;
    }
    const room = /^\[\[(жол|орын|бет)(?::(\d{1,2}))?\]\]$/.exec(s);
    if (room) { out.push({ t: room[1] === 'жол' ? 'lines' : room[1] === 'орын' ? 'box' : 'page', n: Math.max(1, Math.min(20, Number(room[2]) || 1)) }); continue }
    const img = /^!\[(.*?)\]\(photo:([\w-]+)\)$/.exec(s), h = /^(#{1,6})\s+(.*)$/.exec(s);
    if (img) out.push({ t: 'img', text: img[1], id: img[2] });
    else if (h) out.push({ t: 'h', level: h[1].length, text: h[2].replace(/\*\*/g, '') });
    else out.push({ t: 'p', text: s.replace(/^[*-]\s+/, '• ') });
  }
  return out;
}
const cell = (s: string) => s.trim().replace(/\|/g, '／').replace(/\n/g, '<br>');
export function toMarkdown(blocks: Block[]) {
  return blocks.map(b => {
    if (b.t === 'h') return '#'.repeat(b.level) + ' ' + b.text.replace(/\n/g, ' ');
    if (b.t === 'img') return `![${b.text.replace(/[\][\n]/g, ' ')}](photo:${b.id})`;
    if (b.t === 'p') return b.text;
    if (b.t !== 'table') return b.t === 'page' ? '[[бет]]' : `[[${b.t === 'lines' ? 'жол' : 'орын'}:${b.n}]]`;
    const n = b.rows[0].length, row = (r: string[]) => '| ' + r.map(cell).join(' | ') + ' |', rule = row(Array(n).fill('---'));
    return (b.head ? [row(b.rows[0]), rule, ...b.rows.slice(1).map(row)] : [row(Array(n).fill('')), rule, ...b.rows.map(row)]).join('\n');
  }).join('\n\n');
}
export const runs = (s: string) => s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map(x => x.startsWith('**') && x.endsWith('**') && x.length > 4 ? { b: true, s: x.slice(2, -2) } : { b: false, s: x });
/** A test has room for answers; it is printed upright, the way it is handed out. */
export const isExam = (b: Block[]) => b.some(x => x.t === 'lines' || x.t === 'box');
export const isWide = (b: Block[]) => !isExam(b) && b.some(x => x.t === 'table' && x.rows[0].length >= 5);
export const widths = (n: number, exam = false) => exam && n === 5 ? [14, 35, 20, 20, 11] : exam && n === 4 ? [28, 14, 47, 11] : n === 2 ? [30, 70] : n === 5 ? [14, 30, 24, 18, 14] : n === 7 ? [5, 17, 22, 23, 9, 12, 12] : Array(n).fill(100 / n);
export const fileName = (s: string) => s.replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 115).trim() || 'Elainplair-ai';
export const photoUrl = (id: string) => '/api/photo?id=' + encodeURIComponent(id);

export function save(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
export async function loadPhoto(id: string) {
  const r = await fetch(photoUrl(id));
  if (!r.ok) return null;
  const img = await createImageBitmap(await r.blob()), c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  c.getContext('2d')!.drawImage(img, 0, 0);
  const blob = await new Promise<Blob>((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('photo')), 'image/jpeg', .9));
  return { data: await blob.arrayBuffer(), w: img.width, h: img.height };
}

/** A plan has a form of its own; every other document is Markdown. */
export async function saveDocx(md: string, title: string) { save(await docxBlob(md, title), fileName(title) + '.docx') }
export async function docxBlob(md: string, title: string) {
  const plan = planIn(md); if (plan) return (await import('./plan')).planDocx(plan, title);
  const d = await import('docx'), blocks = parseBlocks(md), wide = isWide(blocks), font = 'Times New Roman';
  const text = (s: string, o: { size?: number; bold?: boolean } = {}) => runs(s).flatMap(r => r.s.split('\n').map((x, i) => new d.TextRun({ text: x, break: i ? 1 : undefined, bold: o.bold || r.b, font, size: o.size || 24 })));
  const line = { style: d.BorderStyle.SINGLE, size: 4, color: '000000' }, borders = { top: line, bottom: line, left: line, right: line }, total = wide ? 14570 : 9638;
  const children: (InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>)[] = [];
  for (const [at, b] of blocks.entries()) {
    if (b.t === 'h') children.push(new d.Paragraph({ heading: b.level === 1 ? d.HeadingLevel.HEADING_1 : b.level === 2 ? d.HeadingLevel.HEADING_2 : d.HeadingLevel.HEADING_3, alignment: b.level === 1 ? d.AlignmentType.CENTER : undefined, keepNext: true, spacing: { before: 200, after: 100 }, children: [new d.TextRun({ text: b.text, bold: true, font, color: '000000', size: b.level === 1 ? 28 : b.level === 2 ? 26 : 24 })] }));
    else if (b.t === 'p') children.push(new d.Paragraph({ keepNext: ['box', 'lines'].includes(blocks[at + 1]?.t), spacing: { after: 100 }, children: text(b.text) }));
    else if (b.t === 'page') children.push(new d.Paragraph({ children: [new d.PageBreak()] }));
    // One narrow table row for every ruled line keeps the lines at one distance in Word and in LibreOffice.
    else if (b.t === 'lines') children.push(new d.Table({ width: { size: total, type: d.WidthType.DXA }, columnWidths: [total], layout: d.TableLayoutType.FIXED, rows: Array.from({ length: b.n }, () => new d.TableRow({ height: { value: 480, rule: d.HeightRule.EXACT }, children: [new d.TableCell({ borders: { top: { style: d.BorderStyle.NONE, size: 0, color: 'auto' }, left: { style: d.BorderStyle.NONE, size: 0, color: 'auto' }, right: { style: d.BorderStyle.NONE, size: 0, color: 'auto' }, bottom: { style: d.BorderStyle.SINGLE, size: 4, color: '808080' } }, width: { size: total, type: d.WidthType.DXA }, children: [new d.Paragraph({ children: [] })] })] })) }), new d.Paragraph({ children: [] }));
    else if (b.t === 'box') children.push(new d.Table({ width: { size: total, type: d.WidthType.DXA }, columnWidths: [total], layout: d.TableLayoutType.FIXED, rows: [new d.TableRow({ cantSplit: true, height: { value: b.n * 480, rule: d.HeightRule.ATLEAST }, children: [new d.TableCell({ borders, width: { size: total, type: d.WidthType.DXA }, children: [new d.Paragraph({ children: [] })] })] })] }), new d.Paragraph({ children: [] }));
    else if (b.t === 'img') {
      const p = await loadPhoto(b.id);
      if (!p) continue;
      const k = Math.min(420 / p.w, 320 / p.h, 1);
      children.push(new d.Paragraph({ alignment: d.AlignmentType.CENTER, children: [new d.ImageRun({ type: 'jpg', data: p.data, transformation: { width: Math.round(p.w * k), height: Math.round(p.h * k) } })] }));
      if (b.text) children.push(new d.Paragraph({ alignment: d.AlignmentType.CENTER, spacing: { after: 160 }, children: text(b.text, { size: 20 }) }));
    } else {
      const w = widths(b.rows[0].length, isExam(blocks)).map(x => Math.round(x * total / 100));
      children.push(new d.Table({
        width: { size: total, type: d.WidthType.DXA }, columnWidths: w, layout: d.TableLayoutType.FIXED,
        rows: b.rows.map((r, i) => new d.TableRow({
          tableHeader: b.head && i === 0,
          children: r.map((c, j) => new d.TableCell({
            borders, width: { size: w[j], type: d.WidthType.DXA }, margins: { top: 60, bottom: 60, left: 90, right: 90 },
            shading: b.head && i === 0 ? { fill: 'EFEFEF', type: d.ShadingType.CLEAR, color: 'auto' } : undefined,
            children: [new d.Paragraph({ children: text(c, { size: wide ? 20 : 22, bold: b.head ? i === 0 : j === 0 }) })],
          })),
        })),
      }), new d.Paragraph({ children: [] }));
    }
  }
  const doc = new d.Document({ creator: 'Elainplair-ai', title, sections: [{ properties: { page: { size: { width: 11906, height: 16838, orientation: wide ? d.PageOrientation.LANDSCAPE : d.PageOrientation.PORTRAIT }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children }] });
  return d.Packer.toBlob(doc);
}

export function printDoc(md: string, title: string) {
  const win = window.open('', '_blank');
  if (!win) return false;
  const blocks = parseBlocks(md), doc = win.document, style = doc.createElement('style');
  doc.title = title;
  style.textContent = `@page{size:A4 ${isWide(blocks) ? 'landscape' : 'portrait'};margin:15mm}body{font:12pt/1.4 "Times New Roman",serif;color:#000;margin:24px}h1{font-size:15pt;text-align:center}h2{font-size:13pt;margin:16px 0 8px}h3{font-size:12pt;margin:12px 0 4px}h1,h2,h3{break-after:avoid}p{margin:5px 0;white-space:pre-wrap}figure{text-align:center;margin:12px 0}img{max-width:70%;max-height:90mm}table{width:100%;border-collapse:collapse;margin:8px 0 14px;font-size:10.5pt;table-layout:fixed}td,th{border:1px solid #000;padding:5px 7px;text-align:left;vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere}th{background:#efefef}.page{break-after:page}.box{border:1px solid #000;margin:6px 0 14px;break-inside:avoid}p:has(+.box),p:has(+.lines){break-after:avoid}.lines{margin:0 0 12px}.lines i{display:block;height:8.5mm;border-bottom:1px solid #777;break-inside:avoid}@media print{body{margin:0}}`;
  doc.head.append(style);
  const el = (tag: string, s = '') => { const x = doc.createElement(tag); for (const r of runs(s)) { const y = doc.createElement(r.b ? 'b' : 'span'); y.textContent = r.s; x.append(y) } return x };
  for (const b of blocks) {
    if (b.t === 'h') doc.body.append(el('h' + Math.min(3, b.level), b.text));
    else if (b.t === 'p') doc.body.append(el('p', b.text));
    else if (b.t === 'page') doc.body.append(Object.assign(el('div'), { className: 'page' }));
    else if (b.t === 'box') { const x = el('div'); x.className = 'box'; x.style.height = b.n * 8.5 + 'mm'; doc.body.append(x) }
    else if (b.t === 'lines') { const x = el('div'); x.className = 'lines'; for (let i = 0; i < b.n; i++) x.append(el('i')); doc.body.append(x) }
    else if (b.t === 'img') { const f = el('figure'), i = doc.createElement('img'); i.src = location.origin + photoUrl(b.id); f.append(i, el('figcaption', b.text)); doc.body.append(f) }
    else {
      const table = doc.createElement('table'), cols = doc.createElement('colgroup');
      widths(b.rows[0].length, isExam(blocks)).forEach(w => { const c = doc.createElement('col'); c.style.width = w + '%'; cols.append(c) });
      table.append(cols);
      b.rows.forEach((r, i) => { const tr = doc.createElement('tr'); r.forEach((c, j) => tr.append(el((b.head ? i === 0 : j === 0) ? 'th' : 'td', c))); table.append(tr) });
      doc.body.append(table);
    }
  }
  doc.close();
  const pending = [...doc.images].filter(i => !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r }));
  Promise.all(pending).then(() => setTimeout(() => win.print(), 200));
  return true;
}

export type Slide = { title: string; lines: string[]; photo?: string };
/** Slides start at "1-слайд. …" lines or at headings. */
export function toSlides(md: string): Slide[] {
  const out: Slide[] = [];
  for (const b of parseBlocks(md)) {
    if (b.t === 'lines' || b.t === 'box' || b.t === 'page') continue;
    const text = b.t === 'table' ? '' : b.text.replace(/\*\*/g, ''), m = /^(?:\d+\s*-\s*слайд|слайд\s*\d+|slide\s*\d+)\s*[.:—–-]*\s*(.*)$/i.exec(text);
    if (b.t === 'h' || m) out.push({ title: m ? m[1] || text : text, lines: [] });
    else {
      if (!out.length) out.push({ title: text || 'Слайд', lines: [] });
      else if (b.t === 'img') out[out.length - 1].photo = b.id;
      else if (b.t === 'table') out[out.length - 1].lines.push(...b.rows.map(r => r.join(' — ').replace(/\n/g, ' ')));
      else out[out.length - 1].lines.push(text.replace(/^•\s*/, ''));
    }
  }
  return out;
}
