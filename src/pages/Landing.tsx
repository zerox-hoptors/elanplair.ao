import { useEffect, useMemo, useRef, useState } from 'react';
import { call, go, SUBJECTS, useApp } from '../api';
import { art, subjectArt } from '../art';
import { Modes } from '../games/Modes';
import { ART3D, COUNT3D, MODES } from '../games/list';
import { GRADES, PERIODS } from '../../shared/price.js';
import { LabStrip } from './Lab';
import { LABS } from '../../shared/lab/list.js';
import { OPENS, Picker, tenge } from './Price';
import { Field, Logo, Note, Ornament, Subjects } from '../ui';

function Hero() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { let stop = () => {}, on = true; import('../three/hero').then(m => { if (on && ref.current) try { stop = m.heroScene(ref.current) } catch { /* the painted sky stays */ } }); return () => { on = false; stop() } }, []);
  return <canvas ref={ref} aria-hidden="true" />;
}
export function Landing() {
  const { user } = useApp();
  return <div className="landing">
    <header className="hero"><Hero /><div className="topbar"><Logo /><nav aria-label="Бөлімдер"><a href="#docs" onClick={jump}>Құжаттар</a><a href="#play" onClick={jump}>Ойындар</a><a href="#/labs">Зертхана</a><a href="#/ubt">ҰБТ</a><a href="#price" onClick={jump}>Бағасы</a><a href="#apply" onClick={jump}>Өтініш</a></nav><a className="btn glass jointop" href="#/join">Кодпен кіру</a><a className="btn gold" href={user ? '#/app' : '#/login'}>{user ? 'Кабинет' : 'Кіру'}</a></div>
      <div className="lead"><h1>Ұстаздың жұмыс үстелі</h1><p>ҚМЖ, БЖБ және ТЖБ бұйрық талабымен дайындалады, ал қайталау сабағы 3D ат жарысына айналады. 16 пән, <span style={{ whiteSpace: 'nowrap' }}>1–11-сынып.</span></p><div className="row"><a className="btn gold" href="#apply" onClick={jump}>Өтініш беру</a><a className="btn glass" href="#/labs">3D зертхана</a><a className="btn glass" href="#/arena">Ойынды қазір көру</a><a className="btn glass joinlead" href="#/join">Жарысқа кодпен кіру</a></div></div></header>
    <section id="docs" className="band docs"><div><h2>Құжаттың қалпы дайын, мазмұнын ЖИ ұсынады</h2><p>Пән, сынып, тақырып пен оқу мақсатын жазасыз. Кесте, уақыт, балл мен бағалау шкаласын сайт өзі есептейді, сондықтан қосындысы әрқашан дұрыс шығады.</p>
      <dl><div><dt>ҚМЖ</dt><dd>2020 жылғы 6 сәуірдегі №130 бұйрық нысаны: паспорт бөлігі және бес бағанды сабақ барысы.</dd></div><div><dt>БЖБ, ТЖБ</dt><dd>№125 бұйрық: критерий, дескриптор, балл қою кестесі, жауап кілті. БЖБ 7–20 балл, ТЖБ 25 не 30 балл.</dd></div><div><dt>Аралық бағалау</dt><dd>2026 жылғы 1 қыркүйектен 2–4-сыныптарда БЖБ мен ТЖБ орнына өтеді, оған бөлек үлгі бар.</dd></div></dl></div>
      <figure className="sheet"><p>Қысқа мерзімді (сабақ) жоспар</p><table><tbody><tr><th>Бөлім</th><td>Жылулық құбылыстар</td></tr><tr><th>Сынып</th><td>8</td></tr><tr><th>Сабақтың тақырыбы</th><td>Жылу мөлшері. Меншікті жылу сыйымдылық</td></tr><tr><th>Сабақтың мақсаты</th><td>Q = cm(t₂ − t₁) формуласын есеп шығаруда қолданады</td></tr></tbody></table>
        <div className="scroll"><table className="five"><thead><tr><th>Кезеңі / уақыт</th><th>Педагогтің әрекеті</th><th>Оқушының әрекеті</th><th>Бағалау</th><th>Ресурстар</th></tr></thead><tbody><tr><td>Сабақтың ортасы<br />10 мин</td><td>Есеп береді: 2 кг суды 20 °C-тан 70 °C-қа дейін қыздыруға қанша жылу қажет? c = 4200 Дж/(кг·°C)</td><td>Q = 4200 · 2 · 50 = 420 000 Дж = 420 кДж</td><td>Формуланы жазады — 1 балл<br />Есептейді — 1 балл</td><td>Меншікті жылу сыйымдылық кестесі</td></tr></tbody></table></div><figcaption>Үлгі үзіндісі. Дайын құжат Word-қа жүктеледі не басып шығарылады.</figcaption></figure></section>
    <section id="play" className="play"><div className="band"><h2>{MODES.length} ойын, {COUNT3D}-і 3D</h2><p>Тақырыпты жазсаңыз, ЖИ сұрақтарын құрастырып береді. Дайын ойынды сілтемемен жібересіз не интернетсіз ашылатын HTML файл қылып жүктейсіз. Әр пәннің дайын сұрақтары аккаунтсыз да ашық.</p>
      <div className="shots">{SHOW.map(m => <a key={m.id} href={`#/arena/${m.id}`}><img src={ART3D[m.id]} alt="" loading="lazy" width="800" height="500" /><b>{m.name}</b><span>{m.text}</span></a>)}</div>
      <Modes pick={id => go('arena/' + id)} /></div></section>
    <Pro />
    <section className="band subjects"><h2>16 пән</h2><ul>{SUBJECTS.map(s => <li key={s}><a href={`#/arena//${encodeURIComponent(s)}`}><img src={subjectArt(s)} alt="" loading="lazy" width="800" height="600" /><b>{s}</b></a></li>)}</ul></section>
    <section id="price" className="price"><div className="band"><div><h2>Бағасы</h2><p>Бір сынып айына {tenge(1500)}, жылына {tenge(3500)}. {OPENS} Керек сыныптарды белгілеңіз, сомасы өзі есептеледі.</p><p>Төлем Каспи арқылы. Ойындар мен тегін үлгілер ақысыз ашық.</p></div>
      <Picker action={(grades, period, sum) => <button className="btn gold" disabled={!grades.length} onClick={() => { if (user) return go('price' + (grades.length === 1 ? '/' + grades[0] : '')); sessionStorage.setItem('want', `Жазылым: ${grades.join(', ')}-сынып, ${PERIODS[period]}, ${tenge(sum)}`); dispatchEvent(new Event('want')); document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth' }) }}>Жазылу</button>} /></div></section>
    <Faq />
    <section id="apply" className="apply"><div className="band"><div><h2>Аккаунт ашуға өтініш</h2><p>Тіркелуді тек әкімші жасайды. Өтінішіңізді қарап болған соң, логин мен құпиясөзді телефоныңызға не поштаңызға жібереді.</p><img src={art('books')} alt="" loading="lazy" width="800" height="600" /></div><Apply /></div></section>
    <footer><Ornament /><div className="band"><Logo /><p>ЖИ дайындаған құжатты сабаққа қолданар алдында тексеріп шығыңыз.</p><a href="#/login">Кіру</a></div></footer></div>;
}
const FAQ = [['Төлем қалай жасалады?', 'Аккаунтыңызда сыныпты таңдайсыз, сайт соманы, Каспи нөмірін және төлем кодын көрсетеді. Аударған соң «Төледім» дейсіз, әкімші ақшаның түскенін тексеріп, сыныпты ашады.'], ['ҚМЖ-ны өзгертуге бола ма?', 'Иә. Word файлын жүктеп аласыз не «Көшіріп, өзгерту» түймесімен сайттың өзінде түзетесіз.'], ['Жазылым нені ашады?', OPENS], ['Тапсырмаларды кім жазған?', '3D зертхана мен тегін сынақтың тапсырмалары қолмен жазылған. ҰБТ нұсқалары мен олимпиада жинақтарын ЖИ құрастырады, сондықтан оқушыға бермес бұрын қарап шығыңыз.'], ['Интерактивті тақта болмаса ше?', 'Проектор, теледидар не ноутбук жетеді. Презентацияны PowerPoint қылып жүктеп, интернетсіз де көрсетесіз.'], ['Оқушылар тіркелуі керек пе?', 'Жоқ. Оқушы QR не кодпен кіріп, атын жазады.'], ['Жазылым біткенде не болады?', 'Сынып жабылады, бірақ өзіңізге көшірген материалдар мен жүктеген файлдар қалады. Ақша өздігінен алынбайды.']];
const Faq = () => <section className="band faq"><h2>Жиі қойылатын сұрақтар</h2><div>{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>;
/** What the subscription opens, with a free try of each. */
const Pro = () => <section id="lab" className="pro"><div className="band"><div><h2>3D зертхана</h2><p>{LABS.length} тәжірибе: сырғытпаны жылжытсаңыз, құбылыс сол сәтте өзгереді. Өлшемі кестеге жазылады, есебі Word-қа шығады.</p></div><LabStrip /><div className="row"><a className="btn" href="#/labs">Барлық тәжірибе</a></div>
  <div className="duo"><div><h3>ҰБТ сынағы</h3><p>120 тапсырма, 240 минут, 140 балл. Соңында әр қатенің түсіндірмесі шығады. 25 тапсырмалық сынақ тегін.</p><a className="btn gold" href="#/ubt">Тегін сынақты бастау</a></div><div><h3>Олимпиадаға дайындық</h3><p>1–11-сынып, әр пәнге жеңілден қиынға қарай құрастырылған жинақтар мен шешу жолдары.</p><a className="btn" href="#/olymp">Пәндерді көру</a></div></div></div></section>;
const SHOW = ['world', 'race', 'map', 'eagle', 'penalty', 'space'].map(id => MODES.find(m => m.id === id)!);
function jump(e: React.MouseEvent<HTMLAnchorElement>) { e.preventDefault(); document.getElementById(e.currentTarget.getAttribute('href')!.slice(1))?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }

function Apply() {
  const empty = { name: '', email: '', phone: '', school: '', subject: SUBJECTS[0], message: '' }, [f, setF] = useState(empty), [state, setState] = useState<'' | 'busy' | 'sent'>(''), [error, setError] = useState('');
  // The price list above fills in what the visitor has chosen.
  useEffect(() => { const f = () => { const w = sessionStorage.getItem('want'); if (w) setF(x => ({ ...x, message: w })) }; f(); addEventListener('want', f); return () => removeEventListener('want', f) }, []);
  const on = (k: keyof typeof empty) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  if (state === 'sent') return <div className="sent" role="status"><h3>Өтінішіңіз қабылданды</h3><p>Әкімші қарап болған соң, {f.phone} нөміріне не {f.email} поштасына жауап береді.</p><button className="btn plain" onClick={() => { setF(empty); setState('') }}>Тағы бір өтініш</button></div>;
  return <form onSubmit={async e => { e.preventDefault(); setState('busy'); setError(''); try { await call('POST', 'requests', f); setState('sent') } catch (x) { setError((x as Error).message); setState('') } }}>
    <Field label="Аты-жөніңіз"><input required maxLength={100} autoComplete="name" value={f.name} onChange={on('name')} /></Field><Field label="Телефон"><input required type="tel" autoComplete="tel" placeholder="+7 700 000 00 00" value={f.phone} onChange={on('phone')} /></Field>
    <Field label="Email"><input required type="email" autoComplete="email" value={f.email} onChange={on('email')} /></Field><Field label="Пән"><Subjects value={f.subject} set={s => setF({ ...f, subject: s })} /></Field>
    <Field label="Мектеп"><input maxLength={150} value={f.school} onChange={on('school')} /></Field><Field label="Қосымша хабарлама (міндетті емес)"><textarea rows={2} maxLength={1000} value={f.message} onChange={on('message')} /></Field>
    {error && <Note bad>{error}</Note>}<button className="btn" disabled={state === 'busy'}>{state === 'busy' ? 'Жіберілуде…' : 'Өтініш жіберу'}</button></form>;
}
export function Login() {
  const { reload, status } = useApp(), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  return <div className="login"><a href="#/"><Logo /></a><form onSubmit={async e => { e.preventDefault(); setBusy(true); setError(''); try { await call('POST', 'login', { email, password }); await reload() } catch (x) { setError((x as Error).message) } setBusy(false) }}>
    <h1>Кіру</h1><Field label="Логин (email)"><input required type="email" autoComplete="username" autoFocus value={email} onChange={e => setEmail(e.target.value)} /></Field><Field label="Құпиясөз"><input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></Field>
    {error && <Note bad>{error}</Note>}{!status.admin && <Note>Әкімші аккаунты әлі бапталмаған: серверге ADMIN_EMAIL мен ADMIN_PASSWORD енгізу керек.</Note>}<button className="btn" disabled={busy}>{busy ? 'Тексерілуде…' : 'Кіру'}</button><p>Аккаунт жоқ па? <a href="#/" onClick={() => setTimeout(() => document.getElementById('apply')?.scrollIntoView(), 150)}>Өтініш беріңіз</a></p></form><p className="credit">Сурет: seashxlls, CC BY-SA 4.0, кеңейтілді</p></div>;
}
