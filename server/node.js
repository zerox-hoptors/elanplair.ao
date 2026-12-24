// Bridges Node/Vercel requests to the fetch-style API in app.js.
import { api } from './app.js';

async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' || Buffer.isBuffer(req.body) ? req.body : JSON.stringify(req.body);
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 4_000_000) throw Object.assign(new Error('Файл тым үлкен'), { status: 413 });
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

export async function handle(req, res, env, db) {
  let response;
  try {
    const proto = String(req.headers['x-forwarded-proto'] || (env.VERCEL ? 'https' : 'http')).split(',')[0];
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (v) headers.set(k, Array.isArray(v) ? v.join(',') : v);
    const method = req.method || 'GET';
    const body = method === 'GET' || method === 'HEAD' ? undefined : await readBody(req);
    response = await api(new Request(`${proto}://${req.headers.host}${req.url}`, { method, headers, body }), env, db);
  } catch (e) {
    console.error('API error:', e?.stack || e);
    const taken = /UNIQUE/.test(e?.message || '');
    response = Response.json({ error: taken ? 'Бұл email бұрыннан тіркелген.' : e?.status === 413 ? 'Файл тым үлкен.' : 'Сервер қатесі. Қайталап көріңіз.' }, { status: taken ? 409 : e?.status || 500 });
  }
  res.statusCode = response.status;
  for (const [k, v] of response.headers) res.setHeader(k, v);
  res.end(Buffer.from(await response.arrayBuffer()));
}
