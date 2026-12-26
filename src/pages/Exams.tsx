// Ready БЖБ, ТЖБ and interim tests of the whole school programme. Nothing here asks the AI.
import { Suspense, useMemo, useState } from 'react';
import { FileText, FolderPlus } from 'lucide-react';
import { BOOK } from '../../shared/plan/index.js';
import { find, hasTerm, hasTests, SUBJECTS, testsOf, type Course } from '../../shared/plan.js';
import { call, go, ownSubjects, useApp } from '../api';
import { subjectArt } from '../art';
import { isExam, isWide, parseBlocks, runs, widths } from '../export';
import { Note } from '../ui';
import { ExamView } from './Exam';
import { Room } from './Room';
import '../exams.css';

const book = BOOK as unknown as Record<number, Course[]>, name = (c: Course) => c.name || SUBJECTS[c.s];
const GRADES = Array.from({ length: 10 }, (_, i) => i + 2);
const kept = () => { try { return JSON.parse(localStorage.getItem('exams') || '{}') as { g?: number; s?: number } } catch { return {} } };
export default function Exams({ id }: { id?: string }) {
  const { user } = useApp(), own = ownSubjects(user), [was] = useState(kept), l = id ? find(book, id) : null, m = /^(\d+)(?:-(\d+))?$/.exec(id || '');
  const grade = l?.grade || (m && GRADES.includes(+m[1]) ? +m[1] : was.g && GRADES.includes(was.g) ? was.g : 5), list = useMemo(() => book[grade].filter(c => hasTests(c.s)), [grade]);
  const want = m?.[2] ? +m[2] : was.s, c = list.find(x => x.s === want) || list.find(x => own.includes(SUBJECTS[x.s])) || list[0];
  if (id && !l && !m) return <Note bad>Мұндай жиынтық жұмыс табылмады. <a href="#/exams">Тізімге оралу</a></Note>;
  if (l) return <Suspense><a className="back" href={`#/exams/${l.grade}-${id!.split('-')[1]}`}>{l.course}, {l.grade}-сынып</a><h1>{l.kind === 'b' ? `БЖБ №${l.no}` : l.grade >= 5 ? 'ТЖБ' : 'Аралық бағалау'}. {l.term}-тоқсан</h1><p className="sub">{l.section}</p>
    <ExamView id={id!} paper={md => <Paper md={md} />} tools={d => <SaveIt md={d.md} title={`${d.kind}${l.no ? ' №' + l.no : ''}. ${l.course}, ${l.term}-тоқсан`} kind={d.kind} grade={l.grade} subject={l.subject} />} /></Suspense>;
  localStorage.setItem('exams', JSON.stringify({ g: grade, s: c.s }));
  const tests = testsOf(grade, c), terms = [...new Set(c.sections.map(x => x[0]))], term = hasTerm(c.s);
  return <><h1>Дайын БЖБ, ТЖБ</h1><p className="sub">Бүкіл пәнге бөлім мен тоқсан тақырыптары бойынша жасалған. ЖИ керек емес: ашасыз, баллын таңдайсыз, Word қылып аласыз.</p>
    <nav className="gradebar" aria-label="Сынып">{GRADES.map(g => <a key={g} href={'#/exams/' + g} aria-current={g === grade ? 'page' : undefined}>{g}</a>)}<span>сынып</span></nav>
    <nav className="chips examsub" aria-label="Пән">{list.map(x => <a key={x.s} href={`#/exams/${grade}-${x.s}`} aria-current={x === c ? 'page' : undefined}>{name(x)}</a>)}</nav>
    <div className="examhead"><img src={subjectArt(SUBJECTS[c.s])} alt="" width="120" height="90" /><h2>{name(c)}, {grade}-сынып</h2></div>
    <div className="examterms">{terms.map(t => <section key={t}><h3>{t}-тоқсан</h3><ul>{tests.filter(x => x.term === t).map(x => <li key={x.id}><a href={'#/exams/' + x.id}><FileText size={20} /><b>БЖБ №{x.no}</b><span>{x.name}</span></a></li>)}{term && <li className="main"><a href={`#/exams/${grade}-${c.s}-t${t}`}><FileText size={20} /><b>{grade >= 5 ? 'ТЖБ' : 'Аралық бағалау'}</b><span>{grade >= 5 ? 'Тоқсанның бүкіл тақырыбы, 20–30 балл' : 'Тоқсанның бүкіл тақырыбы'}</span></a></li>}</ul></section>)}</div>
    {!term && <p className="sub">Информатикадан ТЖБ өткізілмейді, тек БЖБ бар.</p>}</>;
}
/** The document on the screen, exactly as Word and the printer get it. */
function Paper({ md }: { md: string }) {
  const blocks = useMemo(() => parseBlocks(md), [md]), text = (s: string) => runs(s).map((r, i) => r.b ? <b key={i}>{r.s}</b> : <span key={i}>{r.s}</span>);
  return <div className="editor"><div className="scroll"><article className={'paper' + (isWide(blocks) ? ' wide' : '')}>{blocks.map((b, i) => {
    if (b.t === 'h') { const T = (['h2', 'h2', 'h3'] as const)[Math.min(3, b.level) - 1]; return <T key={i} className={b.level === 1 ? 'top' : ''}>{b.text}</T> }
    if (b.t === 'p') return <p key={i}>{text(b.text)}</p>;
    if (b.t === 'table') return <table key={i}><colgroup>{widths(b.rows[0].length, isExam(blocks)).map((w, k) => <col key={k} style={{ width: w + '%' }} />)}</colgroup><tbody>{b.rows.map((r, y) => <tr key={y}>{r.map((c, x) => { const H = (b.head ? y === 0 : x === 0) ? 'th' : 'td'; return <H key={x}><div>{text(c)}</div></H> })}</tr>)}</tbody></table>;
    return b.t === 'img' ? null : <Room key={i} b={b} />;
  })}</article></div></div>;
}
/** A copy the teacher may correct: it goes to «Материалдарым» and opens in the editor. */
function SaveIt(p: { md: string; title: string; kind: string; grade: number; subject: string }) {
  const { toast } = useApp(), [busy, setBusy] = useState(false);
  return <button className="btn plain" disabled={busy} onClick={async () => { setBusy(true); try { const r = await call<{ id: string }>('POST', 'materials', { title: p.title, grade: p.grade, subject: p.subject, kind: p.kind, content: p.md.replace(/\*\*/g, '') }); toast('Материалдарыңызға сақталды'); go('doc/' + r.id) } catch (e) { toast((e as Error).message, true); setBusy(false) } }}><FolderPlus size={18} />Өзіме сақтап, түзету</button>;
}
