import { aiReady, chat, drawLesson, generateMaterial, generateImage, listen, AIError } from './ai.js';
import { isTool, make, song, speech } from './media.js';
import { livePupil, liveTeacher } from './live.js';
import { questPupil, questTeacher } from './quest.js';
import { joinSubjects } from '../shared/subjects.js';
import { payAdmin, payTeacher } from './pay.js';
import { desk, letters, settings, visited } from './desk.js';
import { rate } from './rate.js';
import { journal } from './journal.js';
import { cameFrom, invites } from './invite.js';
import { backup } from './backup.js';
import { checkMail } from './join.js';
import { forgot } from './forgot.js';
import { mailReady, send } from './mail.js';
import { telegramAdmin } from './telegram.js';
import { pieceOf, quota, SPAN } from './quota.js';
import { extraOpen, extraUser } from './extra.js';

const COOKIE = 'elainplair_session', WEEK = 604_800_000, GAME = 'Ойын жинағы';
// Pupils may open these by link; everything they need is inside the material itself.
const OPEN = [GAME, '3D модель', 'Виртуалды зертхана', 'Сабақ сайты'];
const enc = new TextEncoder();
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
const digest = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export async function hashPassword(value, salt = crypto.randomUUID()) {
  const key = await crypto.subtle.importKey('raw', enc.encode(value), 'PBKDF2', false, ['deriveBits']);
  return salt + ':' + hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 100_000, hash: 'SHA-256' }, key, 256));
}
function equal(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const json = (v, status = 200, headers = {}) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });
const err = (error, status = 400) => json({ error }, status);
const LINES = 'application/x-ndjson';
/** Sends the words while they are being written: one JSON object a line, the last one carries the finished answer. */
function flowing(answer) {
  let on = true;
  return new Response(new ReadableStream({
    async start(c) {
      const send = x => { if (on) c.enqueue(enc.encode(JSON.stringify(x) + '\n')) };
      send({ on: 1 });
      const r = await listen(send, answer).catch(e => { console.error('API error:', e?.stack || e); return err('Сервер қатесі. Қайталап көріңіз.', 500) });
      send({ status: r.status, data: await r.json() }); if (on) c.close();
    },
    cancel() { on = false },
  }), { headers: { 'Content-Type': LINES + '; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no', 'X-Content-Type-Options': 'nosniff' } });
}
const cut = (v, n) => String(v ?? '').trim().slice(0, n);
const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const PHOTO = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

export async function api(req, env, db) {
  const url = new URL(req.url), path = url.pathname, method = req.method, q = k => url.searchParams.get(k) || '';
  const at = (m, p) => method === m && path === '/api/' + p;
  const origin = req.headers.get('origin');
  if (method !== 'GET' && origin && (!URL.canParse(origin) || new URL(origin).host !== url.host)) return err('Сұраныс басқа сайттан келді.', 403);

  const adminEmail = cut(env.ADMIN_EMAIL, 150).toLowerCase(), adminPassword = env.ADMIN_PASSWORD || '';
  if (at('GET', 'status')) return json({ db: Boolean(db), ai: aiReady(env), mail: mailReady(env), admin: Boolean(adminEmail && adminPassword), ...(db ? await settings(db) : {}) });
  if (!db) return err('Дерекқор қосылмаған: TURSO_DATABASE_URL мен TURSO_AUTH_TOKEN мәндерін тексеріңіз.', 503);

  let body = {};
  if (method !== 'GET') {
    const raw = await req.text();
    if (raw.length > 4_000_000) return err('Файл тым үлкен.', 413);
    try { body = JSON.parse(raw || '{}') } catch { return err('Сұраныс пішімі қате.') }
    if (!body || typeof body !== 'object') return err('Сұраныс пішімі қате.');
  }
  const ip = req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  // Counts and checks in one statement, so parallel requests cannot slip past the limit.
  const allow = async (key, max, ms) => {
    const now = Date.now();
    const row = await db.first('INSERT INTO attempts(key,count,until) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN until<=? THEN 1 ELSE count+1 END, until=CASE WHEN until<=? THEN excluded.until ELSE until END RETURNING count', await digest(key), now + ms, now, now);
    return row.count <= max;
  };
  const token = (req.headers.get('cookie') || '').split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  const user = token ? await db.first("SELECT u.id,u.email,u.name,u.role,COALESCE(p.school,'') school,COALESCE(p.subject,'') subject,COALESCE(p.photo,'') photo FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN profiles p ON p.user_id=u.id WHERE s.token=? AND s.expires>? AND NOT EXISTS(SELECT 1 FROM blocks b WHERE b.user_id=u.id)", await digest(token), Date.now()) : null;

  // ---- open to everyone ----
  if (at('GET', 'me')) { if (user) await visited(db, user.id); return json({ user }) }
  if (at('POST', 'logout')) {
    if (token) await db.run('DELETE FROM sessions WHERE token=?', await digest(token));
    return json({ ok: true }, 200, { 'Set-Cookie': `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
  }
  const enter = async (id, now, ...more) => {
    const session = crypto.randomUUID() + crypto.randomUUID();
    await db.batch([...more, ['DELETE FROM sessions WHERE expires<?', now], ['INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)', await digest(session), id, now + WEEK]]);
    return json({ ok: true }, 200, { 'Set-Cookie': `${COOKIE}=${session}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${WEEK / 1000}` });
  };
  // Anybody may open an account; it is always a plain teacher's one.
  if (at('POST', 'register')) {
    const name = cut(body.name, 100), email = cut(body.email, 150).toLowerCase(), password = String(body.password || ''), id = crypto.randomUUID(), now = Date.now();
    if (!name || !isEmail(email)) return err('Аты-жөніңіз бен email-ді дұрыс жазыңыз.');
    if (password.length < 8 || password.length > 200) return err('Құпиясөз кемінде 8 таңба болуы керек.');
    // The administrator's address is never given away, even before their first login.
    const taken = () => err('Бұл email тіркелген. «Кіру» бетінен кіріңіз.', 409);
    if (email === adminEmail || await db.first('SELECT id FROM users WHERE email=?', email)) return taken();
    const mail = await checkMail({ env, db, name, email, given: body.code, ip, allow, hash: hashPassword, digest });
    if (mail) return mail.wait ? json({ wait: true }) : err(mail.error, mail.status);
    // A whole school may sit behind one address.
    if (!await allow('register:' + ip, 40, 3_600_000)) return err('Бұл желіден тым көп аккаунт ашылды. Бір сағаттан кейін қайталаңыз.', 429);
    const r = await db.run("INSERT INTO users(id,email,name,password,role,created) VALUES(?,?,?,?,'teacher',?) ON CONFLICT DO NOTHING", id, email, name, await hashPassword(password), now);
    if (!r.rowsAffected) return taken();
    return enter(id, now, ['DELETE FROM joins WHERE email=?', email], ["INSERT INTO profiles(user_id,school,subject,photo) VALUES(?,?,?,'')", id, cut(body.school, 150), joinSubjects(body.subject)], ...(body.invite ? [cameFrom(body.invite, id, now)] : []));
  }
  if (at('POST', 'login')) {
    const email = cut(body.email, 150).toLowerCase(), password = String(body.password || '').slice(0, 200), now = Date.now(), key = `login:${ip}:${email}`;
    if (!await allow(key, 10, 900_000)) return err('Тым көп әрекет жасалды. 15 минуттан кейін қайталаңыз.', 429);
    // The administrator comes from server secrets on first login; it is never stored in the code.
    if (adminEmail && adminPassword && email === adminEmail && equal(await digest(password), await digest(adminPassword))) {
      const old = await db.first('SELECT id FROM users WHERE email=?', email);
      if (!old) await db.run("INSERT INTO users(id,email,name,password,role,created) VALUES(?,?,'Әкімші',?,'admin',?) ON CONFLICT DO NOTHING", crypto.randomUUID(), email, await hashPassword(password), now);
      else if (env.ADMIN_RESET === '1') await db.run("UPDATE users SET password=?,role='admin' WHERE id=?", await hashPassword(password), old.id);
    }
    const found = await db.first('SELECT * FROM users WHERE email=?', email);
    const expected = found?.password || await hashPassword('-', 'dummy');
    const ok = equal(expected, await hashPassword(password, expected.split(':')[0]));
    if (!found || !ok) return err('Логин немесе құпиясөз қате.', 401);
    const block = await db.first('SELECT why FROM blocks WHERE user_id=?', found.id);
    if (block) return err(`Аккаунтыңыз бұғатталған.${block.why ? ` Себебі: ${block.why}` : ''} Сұрақ болса, әкімшіге хабарласыңыз.`, 403);
    return enter(found.id, now, ['DELETE FROM attempts WHERE key=? OR until<?', await digest(key), now]);
  }
  const again = await forgot({ env, db, method, path, body, ip, allow, adminEmail, hash: hashPassword, digest });
  if (again) return json(again.body, again.status);
  if (at('POST', 'requests')) {
    const name = cut(body.name, 100), email = cut(body.email, 150).toLowerCase(), phone = cut(body.phone, 30);
    if (!name || !isEmail(email) || phone.replace(/\D/g, '').length < 10) return err('Аты-жөніңізді, email мен телефон нөмірін толық жазыңыз.');
    if (!await allow('request:' + ip, 5, 3_600_000)) return err('Өтініш тым көп жіберілді. Бір сағаттан кейін қайталаңыз.', 429);
    // A repeat replaces the pending request. The reply never reveals whether an account exists.
    await db.batch([
      ["DELETE FROM requests WHERE email=? AND status='new'", email],
      ["INSERT INTO requests(id,name,email,phone,school,subject,message,status,created) VALUES(?,?,?,?,?,?,?,'new',?)", crypto.randomUUID(), name, email, phone, cut(body.school, 150), joinSubjects(body.subject), cut(body.message, 1000), Date.now()],
    ]);
    return json({ ok: true });
  }
  // Pupils open a game by its unguessable link without an account.
  if (at('GET', 'play')) {
    const g = await db.first('SELECT title,grade,subject,kind,content FROM materials WHERE id=?', q('id'));
    return g && OPEN.includes(g.kind) ? json({ game: g }) : err('Ойын табылмады.', 404);
  }

  const visit = { db, method, path, body, token: cut(req.headers.get('x-player'), 60), ip, allow }, pupil = await livePupil(visit) || await questPupil(visit);
  if (pupil) return json(pupil.body, pupil.status);

  const free = await extraOpen({ db, method, path, q, user });
  if (free) return json(free.body, free.status);

  if (!user) return err('Алдымен аккаунтқа кіріңіз.', 401);
  const admin = user.role === 'admin', ai = quota(db, user);
  if (at('GET', 'ai-left')) return json(await ai.left());
  const live = user.role === 'student' ? null : await liveTeacher({ db, method, path, body, q, user }) || await questTeacher({ db, method, path, body, q, user });
  if (live) return json(live.body, live.status);

  const more = () => extraUser({ env, db, method, path, body, q, user, allow });
  if (at('POST', 'ubt') && (req.headers.get('accept') || '').includes(LINES)) return flowing(async () => { const r = await more(); return json(r.body, r.status) });
  const extra = await more();
  if (extra) return json(extra.body, extra.status);
  const paid = await payTeacher({ env, db, method, path, body, q, user, allow }) || await journal({ db, method, path, body, q, user }) || await invites({ db, method, path, body, user }) || await letters({ env, db, method, path, body, user, allow }) || await rate({ db, method, path, body, q, user, allow });
  if (paid) return json(paid.body, paid.status);

  // ---- account ----
  if (at('POST', 'profile')) {
    const name = cut(body.name, 100), photo = String(body.photo || '');
    if (!name) return err('Аты-жөніңізді жазыңыз.');
    if (photo && (photo.length > 300_000 || !PHOTO.test(photo))) return err('Фото JPG, PNG немесе WEBP болуы керек.');
    await db.batch([
      ['UPDATE users SET name=? WHERE id=?', name, user.id],
      ['INSERT INTO profiles(user_id,school,subject,photo) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET school=excluded.school,subject=excluded.subject,photo=excluded.photo', user.id, cut(body.school, 150), joinSubjects(body.subject), photo],
    ]);
    return json({ ok: true });
  }
  if (at('POST', 'password')) {
    if (!await allow('password:' + user.id, 10, 900_000)) return err('Тым көп әрекет жасалды. 15 минуттан кейін қайталаңыз.', 429);
    const { password: old } = await db.first('SELECT password FROM users WHERE id=?', user.id), next = String(body.password || '');
    if (!equal(old, await hashPassword(String(body.current || ''), old.split(':')[0]))) return err('Қазіргі құпиясөз қате.');
    if (next.length < 8 || next.length > 200) return err('Жаңа құпиясөз кемінде 8 таңба болуы керек.');
    await db.batch([['UPDATE users SET password=? WHERE id=?', await hashPassword(next), user.id], ['DELETE FROM sessions WHERE user_id=? AND token<>?', user.id, await digest(token)]]);
    return json({ ok: true });
  }

  // ---- administrator only ----
  if (['/api/users', '/api/requests', '/api/stats', '/api/moderate', '/api/orders', '/api/promos', '/api/telegram', '/api/mail', '/api/access', '/api/role'].includes(path) || path.startsWith('/api/desk/')) {
    if (!admin) return err('Бұл бөлім тек әкімшіге ашық.', 403);
    const done = path === '/api/telegram' ? await telegramAdmin({ env, db, method, body, user }) : await payAdmin({ db, method, path, body, q });
    if (done) return json(done.body, done.status);
    if (at('POST', 'mail')) {
      if (!mailReady(env)) return err('Алдымен Vercel-ге GMAIL_USER мен GMAIL_APP_PASSWORD қосыңыз.', 503);
      if (!await allow('mail-test', 10, 3_600_000)) return err('Сынақ хат тым көп жіберілді. Бір сағаттан кейін қайталаңыз.', 429);
      const wrong = await send(env, cut(env.GMAIL_USER, 150), 'Сынақ хат', 'Хат жіберу істеп тұр. Енді мұғалім құпиясөзін ұмытса, код поштасына келеді.');
      return wrong ? err(wrong, 502) : json({ ok: true });
    }
    if (at('GET', 'stats')) return json(await db.first("SELECT (SELECT COUNT(*) FROM users WHERE role<>'admin') teachers,(SELECT COUNT(*) FROM materials) materials,(SELECT COUNT(*) FROM requests WHERE status='new') requests,(SELECT COUNT(*) FROM orders WHERE status='sent') payments,(SELECT COUNT(*) FROM letters WHERE mine=1 AND seen=0) letters,(SELECT COUNT(*) FROM materials WHERE published=2) pending"));
    if (at('GET', 'requests')) return json({ requests: await db.all("SELECT * FROM requests ORDER BY CASE status WHEN 'new' THEN 0 ELSE 1 END,created DESC LIMIT 200") });
    if (at('PATCH', 'requests')) { await db.run('UPDATE requests SET status=? WHERE id=?', body.status === 'rejected' ? 'rejected' : 'new', cut(body.id, 60)); return json({ ok: true }) }
    if (at('DELETE', 'requests')) { await db.run('DELETE FROM requests WHERE id=?', cut(body.id, 60)); return json({ ok: true }) }
    // The main administrator is the one from the server secrets, else the oldest one. Only they appoint others and touch their accounts.
    const root = (await db.first("SELECT id FROM users WHERE role='admin' ORDER BY email=? DESC,created LIMIT 1", adminEmail))?.id, main = user.id === root;
    if (at('GET', 'desk/backup')) { if (!main) return err('Көшірмені тек бас әкімші алады.', 403); const r = await backup(db, q); return json(r.body, r.status) }
    const done2 = await desk({ env, db, method, path, body, q, user, root });
    if (done2) return json(done2.body, done2.status);
    if (at('POST', 'role')) {
      const id = cut(body.id, 60);
      if (!main) return err('Әкімші құқығын тек бас әкімші береді және алады.', 403);
      if (id === root) return err('Бас әкімшінің құқығын алуға болмайды.');
      if (!await db.first('SELECT id FROM users WHERE id=?', id)) return err('Аккаунт табылмады.', 404);
      await db.run('UPDATE users SET role=? WHERE id=?', body.admin === true ? 'admin' : 'teacher', id);
      return json({ ok: true });
    }
    if ((at('PATCH', 'users') || at('DELETE', 'users')) && !main && cut(body.id, 60) !== user.id && (await db.first('SELECT role FROM users WHERE id=?', cut(body.id, 60)))?.role === 'admin') return err('Басқа әкімшінің аккаунтын тек бас әкімші өзгертеді.', 403);
    if (at('GET', 'users')) return json({ root, users: await db.all("SELECT u.id,u.email,u.name,u.role,u.created,(SELECT MAX(day) FROM visits v WHERE v.user_id=u.id) seen,(SELECT why FROM blocks b WHERE b.user_id=u.id) block,(SELECT GROUP_CONCAT(grade) FROM (SELECT grade FROM access a WHERE a.user_id=u.id AND a.until>CAST(strftime('%s','now') AS INTEGER)*1000 ORDER BY grade)) open,COALESCE(p.school,'') school,COALESCE(p.subject,'') subject,(SELECT COUNT(*) FROM materials m WHERE m.owner=u.id) materials FROM users u LEFT JOIN profiles p ON p.user_id=u.id ORDER BY u.created DESC") });
    if (at('GET', 'moderate')) return json({ materials: await db.all('SELECT m.id,m.title,m.grade,m.subject,m.kind,m.created,u.name author FROM materials m JOIN users u ON u.id=m.owner WHERE m.published=2 ORDER BY m.created LIMIT 100') });
    if (at('POST', 'moderate')) { await db.run('UPDATE materials SET published=? WHERE id=? AND published=2', body.approve ? 1 : 0, cut(body.id, 60)); return json({ ok: true }) }
    if (at('DELETE', 'users')) {
      const id = cut(body.id, 60);
      if (id === user.id) return err('Өз аккаунтыңызды өшіруге болмайды.');
      await db.batch([["DELETE FROM ratings WHERE kind='material' AND ref IN (SELECT id FROM materials WHERE owner=?)", id], ['DELETE FROM marks WHERE class IN (SELECT id FROM classes WHERE owner=?)', id], ['DELETE FROM invites WHERE by_user=?', id], ...['live_answers', 'live_players'].map(t => [`DELETE FROM ${t} WHERE game IN (SELECT id FROM live WHERE owner=?)`, id]), ...[['ubt_results', 'user_id'], ['ratings', 'user_id'], ['classes', 'owner'], ['visits', 'user_id'], ['letters', 'user_id'], ['blocks', 'user_id'], ['invites', 'user_id'], ['invite_codes', 'user_id'], ['telegram', 'user_id'], ['orders', 'user_id'], ['resets', 'user_id'], ['access', 'user_id'], ['live', 'owner'], ['sessions', 'user_id'], ['profiles', 'user_id'], ['attachments', 'owner'], ['materials', 'owner'], ['users', 'id']].map(([t, c]) => [`DELETE FROM ${t} WHERE ${c}=?`, id])]);
      return json({ ok: true });
    }
    if (at('POST', 'users') || at('PATCH', 'users')) {
      const email = cut(body.email, 150).toLowerCase(), name = cut(body.name, 100), password = String(body.password || ''), id = method === 'POST' ? crypto.randomUUID() : cut(body.id, 60);
      if (!name || !isEmail(email)) return err('Аты-жөні мен email-ді дұрыс толтырыңыз.');
      if ((method === 'POST' || password) && (password.length < 8 || password.length > 200)) return err('Құпиясөз кемінде 8 таңба болуы керек.');
      if (method === 'POST') {
        const list = [
          ["INSERT INTO users(id,email,name,password,role,created) VALUES(?,?,?,?,'teacher',?)", id, email, name, await hashPassword(password), Date.now()],
          ["INSERT INTO profiles(user_id,school,subject,photo) VALUES(?,?,?,'')", id, cut(body.school, 150), joinSubjects(body.subject)],
        ];
        if (body.requestId) list.push(["UPDATE requests SET status='approved' WHERE id=?", cut(body.requestId, 60)]);
        await db.batch(list);
      } else {
        if (!await db.first('SELECT id FROM users WHERE id=?', id)) return err('Аккаунт табылмады.', 404);
        await db.run('UPDATE users SET email=?,name=? WHERE id=?', email, name, id);
        // A new password signs the teacher out everywhere.
        if (password) await db.batch([['UPDATE users SET password=? WHERE id=?', await hashPassword(password), id], ['DELETE FROM sessions WHERE user_id=?', id]]);
      }
      return json({ ok: true, id });
    }
    return err('Табылмады.', 404);
  }

  // ---- materials (published: 0 private, 2 waiting for the administrator, 1 in the library) ----
  if (at('GET', 'materials')) {
    const list = q('scope') === 'library'
      ? await db.all("SELECT m.id,m.title,m.grade,m.subject,m.kind,m.created,m.published,u.name author,m.owner=? mine,r.stars,r.voices FROM materials m JOIN users u ON u.id=m.owner LEFT JOIN (SELECT ref,ROUND(AVG(stars),1) stars,COUNT(*) voices FROM ratings WHERE kind='material' GROUP BY ref HAVING COUNT(*)>=3) r ON r.ref=m.id WHERE m.published=1 ORDER BY m.created DESC LIMIT 500", user.id)
      : await db.all('SELECT id,title,grade,subject,kind,created,published,1 mine FROM materials WHERE owner=? ORDER BY created DESC LIMIT 500', user.id);
    return json({ materials: list });
  }
  if (at('GET', 'material')) {
    const m = await db.first('SELECT * FROM materials WHERE id=?', q('id'));
    return m && (m.owner === user.id || m.published === 1 || admin) ? json({ material: m, mine: m.owner === user.id }) : err('Материал табылмады.', 404);
  }
  if (at('POST', 'materials')) {
    const title = cut(body.title, 520), content = String(body.content || ''), kind = cut(body.kind, 60) || 'ҚМЖ', grade = Math.min(11, Math.max(1, Math.round(Number(body.grade)) || 5));
    if (!title || !content || content.length > 400_000) return err('Материалдың атауы мен мәтінін тексеріңіз.');
    const published = body.published ? (admin ? 1 : 2) : 0, values = [title, grade, cut(body.subject, 100), kind, content, published];
    if (body.id) {
      const r = await db.run('UPDATE materials SET title=?,grade=?,subject=?,kind=?,content=?,published=? WHERE id=? AND owner=?', ...values, cut(body.id, 60), user.id);
      return r.rowsAffected ? json({ ok: true, id: body.id, published }) : err('Бұл материалды өзгертуге рұқсат жоқ.', 403);
    }
    const id = crypto.randomUUID();
    await db.run('INSERT INTO materials(title,grade,subject,kind,content,published,id,owner,created) VALUES(?,?,?,?,?,?,?,?,?)', ...values, id, user.id, Date.now());
    return json({ ok: true, id, published });
  }
  if (at('DELETE', 'materials')) {
    const r = await db.run('DELETE FROM materials WHERE id=? AND (owner=? OR ?)', cut(body.id, 60), user.id, admin ? 1 : 0);
    if (r.rowsAffected) await db.run("DELETE FROM ratings WHERE kind='material' AND ref=?", cut(body.id, 60));
    return r.rowsAffected ? json({ ok: true }) : err('Материал табылмады.', 404);
  }

  // ---- photos ----
  if (at('GET', 'photos')) return json({ photos: await db.all("SELECT id,name,created FROM attachments WHERE owner=? AND mime LIKE 'image/%' ORDER BY created DESC LIMIT 600", user.id) });
  if (at('POST', 'photos')) {
    const data = String(body.data || '');
    if (!PHOTO.test(data) || data.length > 3_000_000) return err('JPG, PNG немесе WEBP фото таңдаңыз (2 MB дейін).');
    if ((await db.first('SELECT COUNT(*) n FROM attachments WHERE owner=?', user.id)).n >= 600) return err('600 фото шегіне жеттіңіз. Керексізін өшіріңіз.');
    const id = crypto.randomUUID(), [head, b64] = data.split(',');
    await db.run('INSERT INTO attachments(id,owner,name,mime,data,created) VALUES(?,?,?,?,?,?)', id, user.id, cut(body.name, 200) || 'Фото', head.slice(5, -7), b64, Date.now());
    return json({ ok: true, id });
  }
  if (at('DELETE', 'photos')) { await db.run('DELETE FROM attachments WHERE id=? AND owner=?', cut(body.id, 60), user.id); return json({ ok: true }) }
  if (at('GET', 'photo')) {
    const f = await db.first("SELECT a.mime,a.data FROM attachments a WHERE a.id=? AND (a.owner=? OR EXISTS(SELECT 1 FROM materials m WHERE m.owner=a.owner AND (m.published=1 OR (m.published=2 AND ?)) AND instr(m.content,a.id)>0))", q('id'), user.id, admin ? 1 : 0);
    if (!f || !/^image\/(png|jpeg|webp)$/.test(f.mime)) return err('Фото табылмады.', 404);
    return new Response(Uint8Array.from(atob(f.data), c => c.charCodeAt(0)), { headers: { 'Content-Type': f.mime, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' } });
  }

  // ---- AI ----
  if (method === 'POST' && ['/api/generate', '/api/image', '/api/chat', '/api/make', '/api/speech', '/api/song'].includes(path)) {
    const piece = pieceOf(path, body), counts = aiReady(env) && !piece;
    const no = !aiReady(env) || (piece && admin) ? null : piece ? (await allow(`${piece[0]}:${user.id}`, piece[1], SPAN) ? null : 'ЖИ шегіне жеттіңіз. Бірнеше сағаттан кейін қайталаңыз.') : await ai.take();
    if (no) return err(no, 429);
    // A use that brought nothing is given back.
    const answer = async () => { let r; try { return r = await work() } finally { if (counts && !r?.ok) await ai.back() } };
    const work = async () => { try {
      if (path === '/api/chat') {
        const messages = (Array.isArray(body.messages) ? body.messages : []).slice(-12).map(m => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', text: cut(m?.text, 4000) })).filter(m => m.text);
        if (messages.at(-1)?.role !== 'user') return err('Сұрағыңызды жазыңыз.');
        return json(await chat(env, messages, user.subject));
      }
      if (path === '/api/speech' || path === '/api/song') {
        const text = cut(body.text, path === '/api/speech' ? 900 : 1500);
        if (!text) return err('Мәтін бос.');
        return json(await (path === '/api/speech' ? speech : song)(env, { text, voice: body.voice, prompt: cut(body.prompt, 400) }));
      }
      const topic = cut(body.topic, 801);
      if (!topic || topic.length > (path === '/api/image' ? 800 : 500)) return err('Тақырыпты жазыңыз (500 таңбаға дейін).');
      const words = (v, n) => (Array.isArray(v) ? v : []).slice(0, 4).map(x => cut(x, n)), heads = words(body.heads, 60);
      if (path === '/api/image' && heads.length > 1 && heads.every(Boolean)) return json(await drawLesson(env, { topic, heads, scenes: words(body.scenes, 300), subject: cut(body.subject, 100), grade: Math.min(11, Math.max(1, Math.round(Number(body.grade)) || 5)) }));
      if (path === '/api/image') return json(await generateImage(env, { prompt: topic, style: cut(body.style, 30) }));
      const grade = Number(body.grade);
      if (!Number.isInteger(grade) || grade < 1 || grade > 11) return err('Сыныпты 1–11 аралығында таңдаңыз.');
      const input = {
        topic, grade, subject: cut(body.subject, 100), objective: cut(body.objective, 1500), section: cut(body.section, 300), quarter: cut(body.quarter, 10), notes: cut(body.notes, 1000), goal: cut(body.goal, 1000), count: body.count,
        language: ['kk', 'ru', 'en'].includes(body.language) ? body.language : 'kk',
      };
      if (path === '/api/make') {
        if (!isTool(body.tool)) return err('Мұндай құрал жоқ.', 404);
        return json(await make(env, { ...input, tool: body.tool, source: cut(body.source, 20_000), style: cut(body.style, 60), hours: body.hours, done: cut(body.done, 3000), url: cut(body.url, 300), html: String(body.html || '').slice(0, 80_000), edit: cut(body.edit, 1000) }));
      }
      return json(await generateMaterial(env, {
        ...input, kind: cut(body.kind, 60) || 'ҚМЖ', sub: cut(body.sub, 80), teacher: cut(body.teacher, 150), school: cut(body.school, 150), date: cut(body.date, 40),
        level: cut(body.level, 20), source: cut(body.source, 8000), minutes: body.minutes, points: body.points, slides: body.slides,
      }));
    } catch (e) { if (e instanceof AIError) return err(e.message, e.status); throw e } };
    return (req.headers.get('accept') || '').includes(LINES) ? flowing(answer) : answer();
  }
  return err('Табылмады.', 404);
}
