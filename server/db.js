import { createClient } from '@libsql/client';

// Every statement is idempotent, so an existing database keeps its users and materials.
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS materials (id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, grade INTEGER NOT NULL, subject TEXT NOT NULL, kind TEXT NOT NULL, content TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS attachments (id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL, mime TEXT NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS requests (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, school TEXT NOT NULL, subject TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS profiles (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, school TEXT NOT NULL, subject TEXT NOT NULL, photo TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS live (id TEXT PRIMARY KEY, code TEXT NOT NULL, owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, subject TEXT NOT NULL, content TEXT NOT NULL, total INTEGER NOT NULL, seconds INTEGER NOT NULL, teams INTEGER NOT NULL, phase TEXT NOT NULL, at INTEGER NOT NULL, opens INTEGER NOT NULL, closes INTEGER NOT NULL, scored INTEGER NOT NULL, created INTEGER NOT NULL, auto INTEGER NOT NULL DEFAULT 0, next INTEGER NOT NULL DEFAULT 0)',
  "CREATE UNIQUE INDEX IF NOT EXISTS live_code_idx ON live(code) WHERE code<>''",
  'CREATE INDEX IF NOT EXISTS live_owner_idx ON live(owner)',
  "CREATE TABLE IF NOT EXISTS live_players (id TEXT PRIMARY KEY, game TEXT NOT NULL REFERENCES live(id) ON DELETE CASCADE, name TEXT NOT NULL, avatar TEXT NOT NULL, team INTEGER NOT NULL, score INTEGER NOT NULL DEFAULT 0, streak INTEGER NOT NULL DEFAULT 0, right INTEGER NOT NULL DEFAULT 0, gain INTEGER NOT NULL DEFAULT 0, fifty INTEGER NOT NULL DEFAULT -1, emote TEXT NOT NULL DEFAULT '', emote_at INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL, joined INTEGER NOT NULL)",
  'CREATE INDEX IF NOT EXISTS live_players_idx ON live_players(game)',
  'CREATE TABLE IF NOT EXISTS live_answers (game TEXT NOT NULL REFERENCES live(id) ON DELETE CASCADE, at INTEGER NOT NULL, player TEXT NOT NULL, choice INTEGER NOT NULL, ms INTEGER NOT NULL, x2 INTEGER NOT NULL, PRIMARY KEY(game, at, player))',
  'CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id)',
  'CREATE INDEX IF NOT EXISTS materials_owner_idx ON materials(owner)',
  'CREATE INDEX IF NOT EXISTS attachments_owner_idx ON attachments(owner)',
  'CREATE INDEX IF NOT EXISTS requests_status_idx ON requests(status, created)',
];

export async function openDb(url, authToken) {
  // A whole class asks at once; the default of 20 parallel queries made pupils queue.
  const client = createClient({ url, authToken, concurrency: 100 });
  // Every new server instance starts here, so a ready database costs one short question.
  try { await client.execute('SELECT auto,next FROM live LIMIT 0') } catch {
    await client.batch(SCHEMA, 'write');
    // Databases made before these columns existed.
    for (const c of ['auto', 'next']) try { await client.execute(`ALTER TABLE live ADD COLUMN ${c} INTEGER NOT NULL DEFAULT 0`) } catch (e) { if (!/duplicate column/i.test(e?.message || '')) throw e }
  }
  const plain = r => r.rows.map(row => ({ ...row }));
  return {
    all: async (sql, ...args) => plain(await client.execute({ sql, args })),
    first: async (sql, ...args) => plain(await client.execute({ sql, args }))[0] || null,
    run: (sql, ...args) => client.execute({ sql, args }),
    batch: list => client.batch(list.map(([sql, ...args]) => ({ sql, args })), 'write'),
    /** Several questions in one trip to the database. */
    read: async list => (await client.batch(list.map(([sql, ...args]) => ({ sql, args })), 'read')).map(plain),
    close: () => client.close(),
  };
}
