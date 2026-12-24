import '@fontsource-variable/onest';
import '@fontsource-variable/geologica';
import './style.css';
import './games.css';
import { lazy, StrictMode, Suspense, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bot, FileText, Gamepad2, Home, Image, Library, LogOut, Menu, QrCode, ShieldCheck, Sparkles, TimerReset, UserRound, X } from 'lucide-react';
import { App, call, go, useRoute, type Status, type User } from './api';
import { Avatar, Logo, Note, Ornament, Spin } from './ui';
import { Landing, Login } from './pages/Landing';
import { Dashboard, LibraryPage } from './pages/Home';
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
import { Chat, Photos } from './pages/Ai';

const Quest = lazy(() => import('./pages/Quest').then(m => ({ default: m.QuestHost }))), QuestJoin = lazy(() => import('./pages/Quest').then(m => ({ default: m.QuestJoin })));
const Admin = lazy(() => import('./pages/Admin').then(m => ({ default: m.Admin }))), Tools = lazy(() => import('./pages/Tools').then(m => ({ default: m.Tools })));
const NAV = [['app', 'Басты бет', Home], ['ai', 'ЖИ құралдар', Sparkles], ['studio', 'Құжат құрау', FileText], ['games', 'Ойындар', Gamepad2], ['library', 'Кітапхана', Library], ['photos', 'Фото', Image], ['chat', 'ЖИ көмекші', Bot], ['qr', 'QR код жасау', QrCode], ['tools', 'Сынып құралдары', TimerReset], ['profile', 'Профиль', UserRound]] as const;

function Root() {
  const [page, id, sub] = useRoute(), [user, setUser] = useState<User | null | undefined>(undefined), [status, setStatus] = useState<Status>({ db: true, ai: false, admin: true }), [msg, setMsg] = useState<{ s: string; bad?: boolean; n: number } | null>(null), [open, setOpen] = useState(false);
  const reload = useCallback(async () => {
    const [m, s] = await Promise.allSettled([call<{ user: User | null }>('GET', 'me'), call<Status>('GET', 'status')]);
    setUser(m.status === 'fulfilled' ? m.value.user : null);
    if (s.status === 'fulfilled') setStatus(s.value);
  }, []);
  const toast = useCallback((s: string, bad?: boolean) => setMsg({ s, bad, n: Date.now() }), []);
  useEffect(() => { reload() }, [reload]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 4500); return () => clearTimeout(t) }, [msg]);
  useEffect(() => setOpen(false), [page, id]);
  const open2 = ['', 'login', 'play', 'arena', 'join', 'q'].includes(page);
  useEffect(() => { if (user === null && !open2) go('login'); if (user && page === 'login') go('app') }, [user, page, open2]);

  let view;
  if (page === 'play') view = <Shared key={id} id={id} />;
  else if (page === 'join') view = <Join key={id} code={id || ''} />;
  else if (page === 'q') view = <Suspense fallback={<Spin />}><QuestJoin key={id} code={id || ''} /></Suspense>;
  else if (page === 'arena') view = <Arena open />;
  else if (user === undefined) view = <Spin />;
  else if (!page) view = <Landing />;
  else if (!user) view = <Login />;
  else if (page === 'quest') view = <Suspense fallback={<Spin />}><Quest key={id} id={id} /></Suspense>;
  else if (page === 'live') view = <Host key={id} id={id} />;
  else {
    const body = page === 'studio' ? <Studio key={id} first={id} /> : page === 'doc' ? <Editor key={id} id={id} /> : page === 'games' ? <Arena /> : page === 'game' ? <GameEditor key={id} id={id} /> : page === 'library' ? <LibraryPage /> : page === 'photos' ? <Photos /> : page === 'chat' ? <Chat /> : page === 'ai' ? <AiTools /> : page === 'make' ? <Make tool={id as Tool} id={sub} /> : page === 'year' ? <Year /> : page === 'pack' ? <Pack /> : page === 'open' ? <OpenLesson /> : page === 'summary' ? <Summary /> : page === 'qr' ? <QrPage /> : page === 'tools' ? <Tools /> : page === 'profile' ? <Profile key={user.photo + user.name} /> : page === 'admin' && user.role === 'admin' ? <Admin /> : <Dashboard />;
    const here = page === 'doc' ? 'studio' : page === 'game' ? 'games' : ['make', 'year', 'pack', 'open', 'summary'].includes(page) ? 'ai' : page || 'app';
    view = <div className="shell"><div className="phonebar"><button className="icon" aria-label="Мәзір" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button><Logo /></div>
      <nav className={open ? 'side open' : 'side'} aria-label="Негізгі мәзір"><a href="#/" className="home"><Logo /></a><Ornament />
        <ul>{NAV.map(([p, name, I]) => <li key={p}><a href={'#/' + p} aria-current={here === p ? 'page' : undefined}><I size={20} />{name}</a></li>)}{user.role === 'admin' && <li><a href="#/admin" aria-current={here === 'admin' ? 'page' : undefined}><ShieldCheck size={20} />Әкімші</a></li>}</ul>
        <div className="me"><Avatar name={user.name} photo={user.photo} /><div><b>{user.name}</b><span>{user.role === 'admin' ? 'Әкімші' : user.subject || 'Ұстаз'}</span></div><button className="icon" aria-label="Шығу" onClick={async () => { await call('POST', 'logout', {}).catch(() => {}); setUser(null); go('') }}><LogOut size={19} /></button></div></nav>
      <main className="work"><Suspense fallback={<Spin />}>{body}</Suspense></main></div>;
  }
  return <App.Provider value={{ user: user ?? null, status, reload, toast }}>{!status.db && <Note bad>Дерекқор қосылмаған. Серверге TURSO_DATABASE_URL мен TURSO_AUTH_TOKEN енгізу керек; оған дейін аккаунтқа кіру мен өтініш жұмыс істемейді.</Note>}{view}{msg && <div key={msg.n} className={'toast' + (msg.bad ? ' bad' : '')} role={msg.bad ? 'alert' : 'status'}>{msg.s}</div>}</App.Provider>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>);
