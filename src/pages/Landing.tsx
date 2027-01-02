import { SeasonHero, useSeason } from '../Season';
import { useEffect, useMemo, useRef, useState } from 'react';
import { call, go, next, SUBJECTS, useApp } from '../api';
import { art, subjectArt } from '../art';
import { Modes } from '../games/Modes';
import { ART3D, COUNT3D, MODES } from '../games/list';
import { LabStrip } from './Lab';
import { LABS } from '../../shared/lab/list.js';
import { Cost, OPENS, Picker } from './Price';
import { Field, Logo, Note, Ornament, SubjectsPick } from '../ui';

function Hero() {
  const ref = useRef<HTMLCanvasElement>(null), season = useSeason();
  useEffect(() => { let stop = () => {}, on = true; import('../three/hero').then(m => { if (on && ref.current) try { stop = m.heroScene(ref.current, season) } catch { /* the painted sky stays */ } }); return () => { on = false; stop() } }, [season]);
  return <canvas ref={ref} aria-hidden="true" />;
}
export function Landing() {
  const { user } = useApp();
  return <div className="landing">
    <header className="hero"><Hero /><SeasonHero /><div className="topbar"><Logo /><nav aria-label="Бөлімдер"><a href="#docs" onClick={jump}>Құжаттар</a><a href="#play" onClick={jump}>Ойындар</a><a href="#/labs">Зертхана</a><a href="#/ubt">ҰБТ</a><a href="#price" onClick={jump}>Бағасы</a>{!user && <a href="#/register">Тіркелу</a>}</nav><a className="btn glass jointop" href="#/join">Кодпен кіру</a><a className="btn gold" href={user ? '#/app' : '#/login'}>{user ? 'Кабинет' : 'Кіру'}</a></div>
      <div className="lead"><h1>Ұстаздың жұмыс үстелі</h1><p>ҚМЖ, БЖБ және ТЖБ бұйрық талабымен дайындалады, ал қайталау сабағы 3D ат жарысына айналады. 16 пән, <span style={{ whiteSpace: 'nowrap' }}>1–11-сынып.</span></p><div className="row"><a className="btn gold" href={user ? '#/app' : '#/register'}>{user ? 'Кабинетке өту' : 'Тегін тіркелу'}</a><a className="btn glass" href="#/labs">3D зертхана</a><a className="btn glass" href="#/arena">Ойынды қазір көру</a><a className="btn glass joinlead" href="#/join">Жарысқа кодпен кіру</a></div></div></header>
    <section id="docs" className="band docs"><div><h2>Құжаттың қалпы дайын, мазмұнын ЖИ ұсынады</h2><p>Пән, сынып, тақырып пен оқу мақсатын жазасыз. Кесте, уақыт, балл мен бағалау шкаласын сайт өзі есептейді, сондықтан қосындысы әрқашан дұрыс шығады.</p>
      <dl><div><dt>ҚМЖ</dt><dd>2020 жылғы 6 сәуірдегі №130 бұйрық нысаны. Оған жауаптар кілті, бағалау парағы мен оқушының жұмыс парағы қосылады.</dd></div><div><dt>БЖБ, ТЖБ</dt><dd>№125 бұйрық: критерий, дескриптор, балл қою кестесі, жауап кілті. БЖБ 7–20 балл, ТЖБ 20–30 балл.</dd></div><div><dt>Аралық бағалау</dt><dd>2026 жылғы 1 қыркүйектен 2–4-сыныптарда БЖБ мен ТЖБ орнына өтеді, оған бөлек үлгі бар.</dd></div></dl></div>
      <figure className="sheet"><p>Қысқа мерзімді (сабақ) жоспар</p><table><tbody><tr><th>Бөлім</th><td>Жылулық құбылыстар</td></tr><tr><th>Сынып</th><td>8</td></tr><tr><th>Сабақтың тақырыбы</th><td>Жылу мөлшері. Меншікті жылу сыйымдылық</td></tr><tr><th>Сабақтың мақсаты</th><td>Q = cm(t₂ − t₁) формуласын есеп шығаруда қолданады</td></tr></tbody></table>
        <div className="scroll"><table className="five"><thead><tr><th>Кезеңі / уақыт</th><th>Педагогтің әрекеті</th><th>Оқушының әрекеті</th><th>Бағалау</th><th>Ресурстар</th></tr></thead><tbody><tr><td>Сабақтың ортасы<br />10 мин</td><td>Есеп береді: 2 кг суды 20 °C-тан 70 °C-қа дейін қыздыруға қанша жылу қажет? c = 4200 Дж/(кг·°C)</td><td>Q = 4200 · 2 · 50 = 420 000 Дж = 420 кДж</td><td>Формуланы жазады — 1 балл<br />Есептейді — 1 балл</td><td>Меншікті жылу сыйымдылық кестесі</td></tr></tbody></table></div><figcaption>Үлгі үзіндісі. Дайын құжат Word-қа жүктеледі не басып шығарылады.</figcaption></figure></section>
    <section id="play" className="play"><div className="band"><h2>{MODES.length} ойын, {COUNT3D}-і 3D</h2><p>Тақырыпты жазсаңыз, ЖИ сұрақтарын құрастырып береді. Дайын ойынды сілтемемен жібересіз не интернетсіз ашылатын HTML файл қылып жүктейсіз. Әр пәннің дайын сұрақтары аккаунтсыз да ашық.</p>
      <div className="shots">{SHOW.map(m => <a key={m.id} href={`#/arena/${m.id}`}><img src={ART3D[m.id]} alt="" loading="lazy" width="800" height="500" /><b>{m.name}</b><span>{m.text}</span></a>)}</div>
      <Modes pick={id => go('arena/' + id)} /></div></section>
    <Pro />
    <section className="band subjects"><h2>16 пән</h2><ul>{SUBJECTS.map(s => <li key={s}><a href={`#/arena//${encodeURIComponent(s)}`}><img src={subjectArt(s)} alt="" loading="lazy" width="800" height="600" /><b>{s}</b></a></li>)}</ul></section>
    <section id="price" className="price"><div className="band"><div><h2>Бағасы</h2><p>Бір сынып айына <Cost p="month" />, жылына <Cost p="year" />. {OPENS} Керек сыныптарды белгілеңіз, сомасы өзі есептеледі.</p><p>Төлем Каспи арқылы. Ойындар мен тегін үлгілер ақысыз ашық.</p></div>
      <Picker action={grades => <button className="btn gold" disabled={!grades.length} onClick={() => { const to = 'price' + (grades.length === 1 ? '/' + grades[0] : ''); if (user) return go(to); sessionStorage.setItem('want', to); go('register') }}>Жазылу</button>} /></div></section>
    <Faq />
    {!user && <section id="apply" className="apply"><div className="band"><div><h2>Аккаунт ашыңыз, тегін</h2><p>Бір минут кетеді, ешкімнің рұқсатын күтпейсіз. Құжаттарыңыз сақталады, ЖИ құралдары мен ойын құрастыру ашылады.</p><img src={art('books')} alt="" loading="lazy" width="800" height="600" /></div><SignUp /></div></section>}
    <footer><Ornament /><div className="band"><Logo /><p>ЖИ дайындаған құжатты сабаққа қолданар алдында тексеріп шығыңыз.</p><span className="legal"><a href="/privacy.html">Құпиялылық</a> <a href="/terms.html">Пайдалану шарты</a> <a href="/refund.html">Ақша қайтару</a></span><a href="#/login">Кіру</a></div></footer></div>;
}
const FAQ = [['Төлем қалай жасалады?', 'Аккаунтыңызда сыныпты таңдайсыз, сайт соманы, Каспи нөмірін және төлем кодын көрсетеді. Аударған соң «Төледім» дейсіз, әкімші ақшаның түскенін тексеріп, сыныпты ашады.'], ['ҚМЖ-ны өзгертуге бола ма?', 'Иә. Word файлын жүктеп аласыз не «Көшіріп, өзгерту» түймесімен сайттың өзінде түзетесіз.'], ['Жазылым нені ашады?', OPENS], ['Тапсырмаларды кім жазған?', '3D зертхана мен тегін сынақтың тапсырмалары қолмен жазылған. ҰБТ нұсқалары мен олимпиада жинақтарын ЖИ құрастырады, сондықтан оқушыға бермес бұрын қарап шығыңыз.'], ['Интерактивті тақта болмаса ше?', 'Проектор, теледидар не ноутбук жетеді. Презентацияны PowerPoint қылып жүктеп, интернетсіз де көрсетесіз.'], ['Оқушылар тіркелуі керек пе?', 'Жоқ. Оқушы QR не кодпен кіріп, атын жазады.'], ['Жазылым біткенде не болады?', 'Сынып жабылады, бірақ өзіңізге көшірген материалдар мен жүктеген файлдар қалады. Ақша өздігінен алынбайды.']];
const Faq = () => <section className="band faq"><h2>Жиі қойылатын сұрақтар</h2><div>{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>;
/** What the subscription opens, with a free try of each. */
const Pro = () => <section id="lab" className="pro"><div className="band"><div><h2>3D зертхана</h2><p>{LABS.length} тәжірибе: сырғытпаны жылжытсаңыз, құбылыс сол сәтте өзгереді. Өлшемі кестеге жазылады, есебі Word-қа шығады.</p></div><LabStrip /><div className="row"><a className="btn" href="#/labs">Барлық тәжірибе</a></div>
  <div className="duo"><div><h3>ҰБТ сынағы</h3><p>120 тапсырма, 240 минут, 140 балл. Соңында әр қатенің түсіндірмесі шығады. 25 тапсырмалық сынақ тегін.</p><a className="btn gold" href="#/ubt">Тегін сынақты бастау</a></div><div><h3>Олимпиадаға дайындық</h3><p>1–11-сынып, әр пәнге жеңілден қиынға қарай құрастырылған жинақтар мен шешу жолдары.</p><a className="btn" href="#/olymp">Пәндерді көру</a></div></div></div></section>;
const SHOW = ['world', 'race', 'map', 'eagle', 'penalty', 'space'].map(id => MODES.find(m => m.id === id)!);
function jump(e: React.MouseEvent<HTMLAnchorElement>) { e.preventDefault(); document.getElementById(e.currentTarget.getAttribute('href')!.slice(1))?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }

/** Anybody opens an account at once; nobody has to wait for the administrator. */
function SignUp({ page }: { page?: boolean }) {
  const { reload } = useApp(), [f, setF] = useState({ name: '', email: '', password: '', school: '', subject: '' }), [code, setCode] = useState<string | null>(null), [wait, setWait] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const on = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  useEffect(() => { if (wait < 1) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t) }, [wait]);
  /** Without a code it asks for a letter; the account opens when the code from the letter comes back. */
  const send = async (code?: string) => {
    setBusy(true); setError('');
    try {
      const r = await call<{ wait?: boolean }>('POST', 'register', { ...f, code, invite: sessionStorage.getItem('invite') || undefined });
      if (r.wait) { setCode(''); setWait(60) } else { sessionStorage.removeItem('invite'); await reload(); return go(next()) }
    } catch (x) { setError((x as Error).message) }
    setBusy(false);
  };
  if (code !== null) return <form onSubmit={e => { e.preventDefault(); void send(code) }}>{page && <h1>Поштаңызды растаңыз</h1>}
    <p role="status" className="wide"><b>{f.email}</b> поштасына 6 таңбалы код жіберілді. Көрінбесе, «Спам» бөлімін қараңыз. Код 15 минут жарамды.</p>
    <Field label="Хаттағы код"><input required className="code6" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" title="6 сан" maxLength={6} autoFocus value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} /></Field>
    {error && <Note bad>{error}</Note>}<button className="btn" disabled={busy}>{busy ? 'Тексерілуде…' : 'Растап, аккаунт ашу'}</button>
    <div className="row wide"><button type="button" className="btn plain" disabled={busy || wait > 0} onClick={() => void send()}>{wait > 0 ? `Қайта жіберу: ${wait} с` : 'Кодты қайта жіберу'}</button><button type="button" className="btn plain" onClick={() => { setCode(null); setError('') }}>Email-ді түзету</button></div></form>;
  return <form onSubmit={async e => { e.preventDefault(); void send(code ?? undefined) }}>{page && <h1>Тіркелу</h1>}
    <Field label="Аты-жөніңіз"><input required maxLength={100} autoComplete="name" value={f.name} onChange={on('name')} /></Field><Field label="Email"><input required type="email" maxLength={150} autoComplete="username" value={f.email} onChange={on('email')} /></Field>
    <Field label="Құпиясөз" hint="Кемінде 8 таңба."><input required type="password" minLength={8} maxLength={200} autoComplete="new-password" value={f.password} onChange={on('password')} /></Field>
    <SubjectsPick label="Пәндеріңіз (міндетті емес)" value={f.subject} set={subject => setF({ ...f, subject })} /><Field label="Мектеп (міндетті емес)"><input maxLength={150} value={f.school} onChange={on('school')} /></Field>
    {error && <Note bad>{error}</Note>}<p className="agree">Аккаунт ашсаңыз, <a href="/terms.html" target="_blank" rel="noopener">пайдалану шарты</a> мен <a href="/privacy.html" target="_blank" rel="noopener">құпиялылық саясатына</a> келісесіз.</p><button className="btn" disabled={busy}>{busy ? 'Күте тұрыңыз…' : 'Аккаунт ашу'}</button>{page && <p>Аккаунтыңыз бар ма? <a href="#/login">Кіріңіз</a></p>}</form>;
}
/** A colleague's link carries their code; it is kept until the account is opened. */
export function Register({ invite }: { invite?: string }) {
  useEffect(() => { if (invite) sessionStorage.setItem('invite', invite) }, [invite]);
  return <div className="login"><a href="#/"><Logo /></a><SignUp page /><p className="credit">Сурет: seashxlls, CC BY-SA 4.0, кеңейтілді</p></div>;
}
export function Login() {
  const { reload, status } = useApp(), [email, setEmail] = useState(() => sessionStorage.getItem('mail') || ''), [password, setPassword] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  return <div className="login"><a href="#/"><Logo /></a><form onSubmit={async e => { e.preventDefault(); setBusy(true); setError(''); try { await call('POST', 'login', { email, password }); await reload() } catch (x) { setError((x as Error).message) } setBusy(false) }}>
    <h1>Кіру</h1><Field label="Логин (email)"><input required type="email" autoComplete="username" autoFocus value={email} onChange={e => setEmail(e.target.value)} /></Field><Field label="Құпиясөз"><input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></Field>
    {error && <Note bad>{error}</Note>}{!status.admin && <Note>Әкімші аккаунты әлі бапталмаған: серверге ADMIN_EMAIL мен ADMIN_PASSWORD енгізу керек.</Note>}<button className="btn" disabled={busy}>{busy ? 'Тексерілуде…' : 'Кіру'}</button><p><a href="#/forgot">Құпиясөзді ұмыттыңыз ба?</a></p><p>Аккаунт жоқ па? <a href="#/register">Тегін ашыңыз</a></p></form><p className="credit">Сурет: seashxlls, CC BY-SA 4.0, кеңейтілді</p></div>;
}
/** The code comes to the teacher's own mailbox; with it they choose a new password and are let in at once. */
export function Forgot() {
  const { reload, status, toast } = useApp(), [email, setEmail] = useState(() => sessionStorage.getItem('mail') || ''), [step, setStep] = useState<'mail' | 'code' | 'new'>('mail'), [code, setCode] = useState(''), [password, setPassword] = useState(''), [twice, setTwice] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), [wait, setWait] = useState(0);
  useEffect(() => { if (wait < 1) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t) }, [wait]);
  const run = async (f: () => Promise<void>) => { setBusy(true); setError(''); try { await f() } catch (x) { setError((x as Error).message) } setBusy(false) };
  const ask = () => run(async () => { await call('POST', 'forgot', { email }); sessionStorage.setItem('mail', email); setStep('code'); setCode(''); setWait(60) });
  const check = () => run(async () => { await call('POST', 'forgot-code', { email, code }); setStep('new') });
  const finish = () => password !== twice ? setError('Екі құпиясөз бірдей емес. Қайта теріңіз.') : run(async () => { await call('POST', 'reset', { email, code, password }); toast('Құпиясөз ауысты'); try { await call('POST', 'login', { email, password }); await reload() } catch (x) { toast((x as Error).message, true); go('login') } });
  return <div className="login"><a href="#/"><Logo /></a><form onSubmit={e => { e.preventDefault(); void (step === 'mail' ? ask() : step === 'code' ? check() : finish()) }}><h1>{step === 'new' ? 'Жаңа құпиясөз' : 'Құпиясөзді қалпына келтіру'}</h1>
    {step === 'mail' ? <><p>Тіркелген поштаңызды (Gmail) жазыңыз. Оған 6 таңбалы код жібереміз.</p><Field label="Email"><input required type="email" maxLength={150} autoComplete="username" autoFocus value={email} onChange={e => setEmail(e.target.value.trim())} /></Field></>
      : step === 'code' ? <><p role="status"><b>{email}</b> поштасына код жіберілді. Көрінбесе, «Спам» бөлімін қараңыз. Код 15 минут жарамды.</p><Field label="Хаттағы код"><input required className="code6" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" title="6 сан" maxLength={6} autoFocus value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} /></Field></>
      : <><p role="status">Код дұрыс. Енді жаңа құпиясөз қойыңыз.</p><input type="text" hidden readOnly autoComplete="username" value={email} /><Field label="Жаңа құпиясөз" hint="Кемінде 8 таңба."><input required type="password" minLength={8} maxLength={200} autoComplete="new-password" autoFocus value={password} onChange={e => setPassword(e.target.value)} /></Field><Field label="Құпиясөзді қайталаңыз"><input required type="password" maxLength={200} autoComplete="new-password" value={twice} onChange={e => { setTwice(e.target.value); setError('') }} /></Field></>}
    {error && <Note bad>{error}</Note>}{status.mail === false && <Note>Хат жіберу әлі қосылмаған. Әкімшіге хабарласыңыз, ол жаңа құпиясөз қойып береді.</Note>}
    <button className="btn" disabled={busy || status.mail === false}>{busy ? 'Күте тұрыңыз…' : step === 'mail' ? 'Код жіберу' : step === 'code' ? 'Кодты тексеру' : 'Құпиясөзді сақтау'}</button>
    {(step === 'code' || (step === 'new' && error)) && <div className="row"><button type="button" className="btn plain" disabled={busy || wait > 0} onClick={() => void ask()}>{wait > 0 ? `Қайта жіберу: ${wait} с` : 'Кодты қайта жіберу'}</button><button type="button" className="btn plain" onClick={() => { setStep('mail'); setError('') }}>Басқа пошта</button></div>}
    <p><a href="#/login">Кіру бетіне қайту</a></p></form><p className="credit">Сурет: seashxlls, CC BY-SA 4.0, кеңейтілді</p></div>;
}
