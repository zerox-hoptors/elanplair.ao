// Turns results into files: one self-contained HTML page and an editable PowerPoint.
import { loadPhoto, save } from '../export';
import type { Show } from '../pages/Stage';
import css from './sheet.css?inline';

const data = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = no; r.readAsDataURL(b) });
export async function sheetHtml(node: HTMLElement, title: string, wide = false) {
  const copy = node.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[data-no]').forEach(x => x.remove());
  await Promise.all([...copy.querySelectorAll('img')].map(async i => { const r = await fetch(i.src); if (r.ok) i.src = await data(await r.blob()); else i.remove() }));
  const esc = title.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
  return `<!DOCTYPE html><html lang="kk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc}</title><style>@page{size:A4 ${wide ? 'landscape' : 'portrait'};margin:${wide ? 0 : '10mm'}}*{box-sizing:border-box}body{margin:0;font:16px/1.5 "Golos Text Variable",Arial,sans-serif;color:#231015;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1,h2,h3,p,ul,ol,figure{margin:0}ul,ol{padding:0}${css}</style></head><body>${copy.outerHTML}</body></html>`;
}
const LOOK: Record<string, [string, string, string, string]> = { anar: ['00707F', 'FFD23E', 'FFFFFF', '17233B'], kok: ['0F4C8A', 'FFD25F', 'F2F8FF', '10243A'], orman: ['1F6B32', 'FFD25F', 'F3FAF2', '12301A'], kesh: ['1B1436', 'FFC12E', '1B1436', 'FFFFFF'] };
/** PowerPoint turns every slide with its own movement; the library cannot write that, so it is added to the finished file. */
async function moving(file: Blob) {
  const Z = (await import('jszip')).default, zip = await Z.loadAsync(file), how = ['<p:push dir="l"/>', '<p:wipe dir="r"/>', '<p:circle/>', '<p:split orient="vert" dir="out"/>', '<p:cover dir="l"/>', '<p:fade/>'];
  for (const name of Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))) { const n = Number(/(\d+)\.xml$/.exec(name)![1]), xml = await zip.file(name)!.async('string'); if (!xml.includes('<p:transition') && xml.includes('</p:clrMapOvr>')) zip.file(name, xml.replace('</p:clrMapOvr>', `</p:clrMapOvr><p:transition spd="med">${how[n % how.length]}</p:transition>`)) }
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', compression: 'DEFLATE' });
}
const FOUR = ['C8262F', '1466B8', '2C7D3F', 'A85A00'];
export async function savePptxShow(d: Show) { save(await showBlob(d), d.title.replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 80) + '.pptx') }
export async function showBlob(d: Show) {
  const P = (await import('pptxgenjs')).default, deck = new P(), [main, gold, paper] = LOOK[d.theme] || LOOK.anar, night = paper === main, F = 'Arial', INK = '17233B', tones = night ? ['6A4BD0', 'C4411C', '1F6B32', '1466B8'] : [main, 'C4411C', '1F6B32', '4B2A7B']; deck.layout = 'LAYOUT_WIDE'; deck.title = d.title;
  for (const [no, s] of d.slides.entries()) {
    const p = deck.addSlide(), cover = ['title', 'end', 'big'].includes(s.type), pic = s.photo ? await loadPhoto(s.photo.replace('photo:', '')) : null, w = pic ? 7.3 : 12.1, tone = cover ? main : tones[no % 4], none = (color: string) => ({ color, width: 0 });
    const circle = (x: number, y: number, k: number, color: string, transparency = 0) => p.addShape('ellipse', { x, y, w: k, h: k, fill: { color, transparency }, line: { color, width: 0, transparency: 100 } });
    const size = (t: string, big: number, room: number) => Math.max(14, Math.round(Math.min(big, big * Math.sqrt(room / Math.max(1, t.length)))));
    p.background = { color: cover ? main : paper === 'FFFFFF' ? 'FFF8EE' : paper };
    if (cover) { circle(9.6, 4.1, 5.6, 'FFFFFF', 88); circle(7.9, 2.6, 2.4, 'FFFFFF', 90); circle(-1.3, -1.6, 3.4, gold, 80) }
    else if (!pic) { circle(10.7, -1.75, 4, tone); p.addText(s.type === 'quiz' ? '?' : String(no), { x: 11.45, y: .15, w: 1.7, h: 1.3, fontFace: F, fontSize: 46, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0 }) }
    if (pic) { let bin = ''; for (const x of new Uint8Array(pic.data)) bin += String.fromCharCode(x); const k = Math.max(5 / pic.w, 7.5 / pic.h), cw = 5 / k, ch = 7.5 / k; p.addImage({ data: 'image/jpeg;base64,' + btoa(bin), x: 8.33, y: 0, w: pic.w * k, h: pic.h * k, sizing: { type: 'crop', x: (pic.w - cw) / 2 * k, y: (pic.h - ch) / 2 * k, w: 5, h: 7.5 } }) }
    for (let i = 0, n = Math.ceil((pic ? 8.3 : 13.4) / .55); i < n; i++) { const color = i % 2 ? gold : cover ? 'E4572E' : tone; p.addShape('parallelogram', { x: i * .55 - .05, y: 7.32, w: .62, h: .18, fill: { color }, line: none(color) }) }
    const list = (a: string[], num = false) => a.map(x => ({ text: x, options: { bullet: num ? { type: 'number' as const } : true, breakLine: true } }));
    if (cover) {
      if (s.big) p.addText(s.big, { x: .6, y: .9, w, h: 2.2, fontFace: F, fontSize: size(s.big, 88, 14), bold: true, color: gold, margin: 0, fit: 'shrink' });
      p.addText(s.title, { x: .6, y: s.big ? 3.2 : 1.6, w, h: s.big ? 1.6 : 2.2, fontFace: F, fontSize: size(s.title, s.big ? 32 : 46, pic ? 40 : 70), bold: true, color: 'FFFFFF', valign: s.big ? 'middle' : 'bottom', margin: 0, fit: 'shrink' });
      if (!s.big) p.addShape('rect', { x: .6, y: 4, w: 2.2, h: .1, fill: { color: gold }, line: none(gold) });
      const rest = [s.text, ...s.points].filter(Boolean); if (rest.length) p.addText(rest.map(x => ({ text: x, options: { breakLine: true } })), { x: .6, y: s.big ? 4.95 : 4.3, w, h: 2.1, fontFace: F, fontSize: size(rest.join(' '), 24, pic ? 170 : 320), color: 'FFFFFF', valign: 'top', margin: 0, fit: 'shrink' });
    } else {
      const wide = pic ? 7.3 : 9.8; p.addText(s.title, { x: .6, y: .35, w: wide, h: 1.15, fontFace: F, fontSize: size(s.title, 36, pic ? 34 : 52), bold: true, color: night ? gold : tone, valign: 'middle', margin: 0, fit: 'shrink' });
      let y = 1.8; if (s.text) { p.addText(s.text, { x: .6, y: 1.55, w: pic ? 7.3 : 10.4, h: .95, fontFace: F, fontSize: size(s.text, 21, pic ? 110 : 170), color: night ? 'FFFFFF' : INK, valign: 'middle', margin: 0, fit: 'shrink' }); y = 2.7 }
      const h = 7 - y;
      if (s.type === 'compare') { const one = pic ? 3.55 : 5.95; [s.left!, s.right!].forEach((c, i) => { const x = .6 + i * (one + .2), t = c.points.join(' '); p.addShape('roundRect', { x, y, w: one, h, fill: { color: i ? gold : tone }, line: none(i ? gold : tone), rectRadius: .16 }); p.addText(c.title, { x: x + .25, y: y + .15, w: one - .5, h: .75, fontFace: F, fontSize: size(c.title, 24, pic ? 18 : 32), bold: true, color: i ? INK : 'FFFFFF', valign: 'middle', margin: 0, fit: 'shrink' }); p.addText(list(c.points), { x: x + .2, y: y + .95, w: one - .4, h: h - 1.1, fontFace: F, fontSize: size(t, 22, pic ? 110 : 230), color: i ? INK : 'FFFFFF', valign: 'top', paraSpaceAfter: 8, fit: 'shrink' }) }) }
      else if (s.type === 'quiz') { const one = pic ? 3.55 : 5.95, high = (h - .2) / 2; s.options!.forEach((o, i) => p.addText([{ text: 'ABCD'[i] + '   ', options: { color: 'FFD23E' } }, { text: o }], { shape: 'roundRect', rectRadius: .16, x: .6 + i % 2 * (one + .2), y: y + (i >> 1) * (high + .2), w: one, h: high, fontFace: F, fontSize: size(o, 28, pic ? 26 : 50), bold: true, color: 'FFFFFF', fill: { color: FOUR[i] }, valign: 'middle', margin: 14, fit: 'shrink' })) }
      else if (s.type === 'steps' && s.points.length) { const one = h / s.points.length; s.points.forEach((t, i) => { p.addShape('line', { x: 1, y: y + i * one + one / 2, w: 0, h: i < s.points.length - 1 ? one : 0, line: { color: gold, width: 4 } }); p.addText(t, { shape: 'roundRect', rectRadius: .12, x: 1.7, y: y + i * one + .06, w: w - 1.1, h: one - .14, fontFace: F, fontSize: size(t, 24, one * (pic ? 55 : 110)), color: INK, fill: { color: 'FFFFFF' }, valign: 'middle', margin: 12, fit: 'shrink' }) }); s.points.forEach((_, i) => p.addText(String(i + 1), { shape: 'ellipse', x: .6, y: y + i * one + one / 2 - .4, w: .8, h: .8, fontFace: F, fontSize: 22, bold: true, color: INK, fill: { color: gold }, align: 'center', valign: 'middle', margin: 0 })) }
      else if (s.points.length) { p.addShape('rect', { x: .6, y, w: .14, h, fill: { color: tone }, line: none(tone) }); p.addText(list(s.points), { x: .76, y, w: w - .16, h, fontFace: F, fontSize: size(s.points.join(' ') + ' '.repeat(s.points.length * 18), 28, (pic ? 170 : 330) * h / 5.2), color: INK, fill: { color: 'FFFFFF' }, valign: 'middle', paraSpaceAfter: 10, margin: 14, fit: 'shrink' }) }
    }
    const note = [s.note, s.type === 'quiz' ? `Дұрыс жауабы: ${'ABCD'[s.answer!]}. ${s.options![s.answer!]}` : ''].filter(Boolean).join('\n'); if (note) p.addNotes(note);
  }
  return moving(await deck.write({ outputType: 'blob' }) as Blob);
}
