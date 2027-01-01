import '@fontsource-variable/golos-text';
import '@fontsource-variable/rubik';
import './style.css';
import './games.css';
import './tex.css';
import './tex';
import { lazy, StrictMode, Suspense, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bot, ClipboardCheck, ClipboardList, CreditCard, DoorOpen, FileText, FlaskConical, FolderOpen, Gamepad2, GraduationCap, Trophy, Home, Image, Library, LogOut, Menu, QrCode, Radio, ShieldCheck, Sparkles, TimerReset, X } from 'lucide-react';
import { App, call, go, next, useRoute, type Status, type User } from './api';
import { Avatar, Logo, Note, Ornament, Spin, Open } from './ui';
import { Forgot, Landing, Login, Register } from './pages/Landing';
import { Dashboard, LibraryPage, MinePage } from './pages/Home';
import { Editor, Studio } from './pages/Docs';
import { Arena, GameEditor, Shared } from './pages/Games';
import { Host, Join } from './pages/Live';
import { Make } from './pages/Make';
import { OpenLesson, Pack, Summary, Year } from './pages/Plans';
import { AiTools } from './pages/Tools2';
import type { Tool } from './media/kinds';
import './media/sheet.css';
import './media/media.css';
import { QrPage } from './pages/Qr';
import { Profile } from './pages/Profile';
import './paid.css';
import { PricePage } from './pages/Price';
import { JournalPage } from './pages/Journal';
import { LettersPage } from './pages/Desk';
import { setTariff } from './pages/Price';
import { keepSeason, keptSeason, Season } from './Season';
import { NoticeBar } from './ui';
import { LabPage, LabsPage } from './pages/Lab';
import { OlympPage, UbtPage } from './pages/Ubt';
import { Chat, Photos } from './pages/Ai';
const Exams = lazy(() => import('./pages/Exams'));

const Quest = lazy(() => import('./pages/Quest').then(m => ({ default: m.QuestHost }))), QuestJoin = lazy(() => import('./pages/Quest').then(m => ({ default: m.QuestJoin })));
const Admin = lazy(() => import('./pages/Admin').then(m => ({ default: m.Admin }))), Tools = lazy(() => import('./pages/Tools').then(m => ({ default: m.Tools })));
const NAV = [['', [['app', 'Басты бет', Home], ['labs', '3D зертхана', FlaskConical], ['ubt', 'ҰБТ', GraduationCap], ['olymp', 'Олимпиада', Trophy], ['price', 'Жазылым', CreditCard]]], ['Жасау', [['exams', 'Дайын БЖБ, ТЖБ', ClipboardCheck], ['studio', 'Құжат құрау', FileText], ['ai', 'Барлық құрал', Sparkles], ['chat', 'ЖИ көмекші', Bot]]], ['Сыныпта', [['games', 'Ойындар', Gamepad2], ['games/live', 'Тірі жарыс', Radio], ['games/quest', '3D квест', DoorOpen], ['journal', 'Сынып журналы', ClipboardList], ['tools', 'Сынып құралдары', TimerReset], ['qr', 'QR код жасау', QrCode]]], ['Сақталған', [['mine', 'Материалдарым', FolderOpen], ['library', 'Кітапхана', Library], ['photos', 'Фото', Image]]]] as const;
/** The places a teacher opens most, always at the thumb on a phone. */
const DOCK = [['app', 'Басты', Home], ['labs', 'Зертхана', FlaskConical], ['ai', 'Құралдар', Sparkles], ['games', 'Ойындар', Gamepad2], ['mine', 'Менікі', FolderOpen]] as const;

function Root() {
  const [page, id, sub] = useRoute(), [user, setUser] = useState<User | null | undefined>(undefined), [status, setStatus] = useState<Status>(() => ({ db: true, ai: false, admin: true, season: keptSeason() })), [msg, setMsg] = useState<{ s: string; bad?: boolean; n: number } | null>(null), [open, setOpen] = useState(false);
  const reload = useCallback(async () => {
    const [m, s] = await Promise.allSettled([call<{ user: User | null }>('GET', 'me'), call<Status>('GET', 'status')]);
    setUser(m.status === 'fulfilled' ? m.value.user : null);
    if (s.status === 'fulfilled') { setTariff(s.value.tariff); setStatus(s.value); keepSeason(s.value) }
  }, []);
  const toast = useCallback((s: string, bad?: boolean) => setMsg({ s, bad, n: Date.now() }), []);
  useEffect(() => { reload() }, [reload]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 4500); return () => clearTimeout(t) }, [msg]);
  useEffect(() => setOpen(false), [page, id, sub]);
  const open2 = ['', 'login', 'register', 'forgot', 'play', 'arena', 'join', 'q', 'labs', 'lab', 'ubt', 'olymp'].includes(page);
  useEffect(() => { if (user === null && !open2) go('login'); if (user && (page === 'login' || page === 'register' || page === 'forgot')) go(next()) }, [user, page, open2]);

  let view;
  if (page === 'play') view = <Shared key={id} id={id} />;
  else if (page === 'join') view = <Join key={id} code={id || ''} />;
  else if (page === 'q') view = <Suspense fallback={<Spin />}><QuestJoin key={id} code={id || ''} /></Suspense>;
  else if (page === 'arena') view = <Arena open />;
  else if (user === undefined) view = <Spin />;
  else if (!page) view = <Landing />;
  else if (!user && ['labs', 'lab', 'ubt', 'olymp'].includes(page)) view = <Open>{page === 'labs' ? <LabsPage key={id} first={id} /> : page === 'lab' ? <LabPage key={id} id={id || ''} /> : page === 'ubt' ? <UbtPage /> : <OlympPage first={id} />}</Open>;
  else if (!user) view = page === 'register' ? <Register invite={id} /> : page === 'forgot' ? <Forgot /> : <Login />;
  else if (page === 'quest') view = <Suspense fallback={<Spin />}><Quest key={id} id={id} /></Suspense>;
  else if (page === 'live') view = <Host key={id} id={id} />;
  else {
    const body = page === 'labs' ? <LabsPage key={id} first={id} /> : page === 'lab' ? <LabPage key={id} id={id || ''} /> : page === 'ubt' ? <UbtPage /> : page === 'olymp' ? <OlympPage first={id} /> : page === 'letters' ? <LettersPage /> : page === 'journal' ? <JournalPage id={id} /> : page === 'price' ? <PricePage first={id} /> : page === 'exams' ? <Exams id={id} /> : page === 'studio' ? <Studio key={id} first={id} /> : page === 'doc' ? <Editor key={id} id={id} /> : page === 'games' ? <Arena /> : page === 'game' ? <GameEditor key={id} id={id} /> : page === 'library' ? <LibraryPage /> : page === 'mine' ? <MinePage /> : page === 'photos' ? <Photos /> : page === 'chat' ? <Chat /> : page === 'ai' ? <AiTools /> : page === 'make' ? <Make tool={id as Tool} id={sub} /> : page === 'year' ? <Year /> : page === 'pack' ? <Pack /> : page === 'open' ? <OpenLesson /> : page === 'summary' ? <Summary /> : page === 'qr' ? <QrPage /> : page === 'tools' ? <Tools /> : page === 'profile' ? <Profile key={user.photo + user.name} /> : page === 'admin' && user.role === 'admin' ? <Admin /> : <Dashboard />;
    const here = page === 'lab' ? 'labs' : page === 'doc' ? 'studio' : page === 'game' ? 'games' : page === 'games' && (id === 'live' || id === 'quest') ? 'games/' + id : ['make', 'year', 'pack', 'open', 'summary'].includes(page) ? 'ai' : page || 'app';
    view = <div className="shell"><div className="phonebar"><Logo /></div>
      <nav className={open ? 'side open' : 'side'} aria-label="Негізгі мәзір"><a href="#/" className="home"><Logo /></a><Ornament />
        <ul>{NAV.map(([group, items]) => <li key={group}>{group && <span>{group}</span>}<ul>{items.map(([p, name, I]) => <li key={p}><a href={'#/' + p} aria-current={here === p ? 'page' : undefined}><I size={19} />{name}</a></li>)}{!group && user.role === 'admin' && <li><a href="#/admin" aria-current={here === 'admin' ? 'page' : undefined}><ShieldCheck size={19} />Әкімші</a></li>}</ul></li>)}</ul>
        <div className="me"><a href="#/profile" aria-label="Профиль" aria-current={here === 'profile' ? 'page' : undefined}><Avatar name={user.name} photo={user.photo} /><div><b>{user.name}</b><span>Профильді ашу</span></div></a><button className="icon" aria-label="Шығу" onClick={async () => { await call('POST', 'logout', {}).catch(() => {}); setUser(null); go('') }}><LogOut size={19} /></button></div></nav>
      <main className="work">{status.notice && <NoticeBar n={status.notice} />}<Suspense fallback={<Spin />}>{body}</Suspense></main>
      <nav className="dock" aria-label="Жылдам мәзір">{DOCK.map(([p, name, I]) => <a key={p} href={'#/' + p} aria-current={!open && here.split('/')[0] === p ? 'page' : undefined}><I size={22} />{name}</a>)}<button aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={22} /> : <Menu size={22} />}Мәзір</button></nav></div>;
  }
  return <App.Provider value={{ user: user ?? null, status, reload, toast }}>{!status.db && <Note bad>Дерекқор қосылмаған. Серверге TURSO_DATABASE_URL мен TURSO_AUTH_TOKEN енгізу керек; оған дейін аккаунтқа кіру мен тіркелу жұмыс істемейді.</Note>}{view}{msg && <div key={msg.n} className={'toast' + (msg.bad ? ' bad' : '')} role={msg.bad ? 'alert' : 'status'}>{msg.s}</div>}<Season page={page} /></App.Provider>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>);
