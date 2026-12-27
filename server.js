'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'users.json');

function loadEnv() {
  const file = path.join(ROOT, '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && !Object.hasOwn(process.env, m[1])) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}
loadEnv();
const PORT = Number(process.env.PORT || 3000);
const DEV_USERNAME = (process.env.DEV_USERNAME || 'ERYZZK').trim().toLowerCase();
const DEV_PASSWORD = process.env.DEV_PASSWORD || '';
let SESSION_SECRET = process.env.SESSION_SECRET || '';
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!SESSION_SECRET) {
  const secretFile = path.join(DATA_DIR, '.session-secret');
  if (fs.existsSync(secretFile)) SESSION_SECRET = fs.readFileSync(secretFile, 'utf8').trim();
  else { SESSION_SECRET = crypto.randomBytes(48).toString('hex'); fs.writeFileSync(secretFile, SESSION_SECRET, { mode: 0o600 }); }
}
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({ users: [] }, null, 2));

function readDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch { return { users: [] }; }
}
function writeDb(db) {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, DB_FILE);
}
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}
function verifyPassword(password, user) {
  const candidate = crypto.scryptSync(password, user.salt, 64);
  const stored = Buffer.from(user.passwordHash, 'hex');
  return stored.length === candidate.length && crypto.timingSafeEqual(stored, candidate);
}
function bootstrapDeveloper() {
  if (!DEV_PASSWORD || DEV_PASSWORD.includes('GANTI_DENGAN') || DEV_PASSWORD.length < 12) {
    console.warn('PERINGATAN: DEV_PASSWORD belum disetel atau kurang dari 12 karakter. Akun Developer belum dibuat.');
    return;
  }
  const db = readDb();
  let dev = db.users.find(u => u.username === DEV_USERNAME);
  if (!dev) {
    const p = hashPassword(DEV_PASSWORD);
    db.users.push({ id: crypto.randomUUID(), username: DEV_USERNAME, displayName: 'ERYZZK', role: 'developer', salt: p.salt, passwordHash: p.hash, createdAt: new Date().toISOString() });
    writeDb(db);
    console.log('Akun Developer ERYZZK berhasil dibuat.');
  } else if (dev.role !== 'developer') {
    dev.role = 'developer'; writeDb(db);
  }
}
bootstrapDeveloper();

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return body + '.' + sig;
}
function unsign(token) {
  if (!SESSION_SECRET || !token) return null;
  const [body, sig] = token.split('.'); if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest();
  let actual; try { actual = Buffer.from(sig, 'base64url'); } catch { return null; }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  try { const data = JSON.parse(Buffer.from(body, 'base64url').toString()); if (data.exp < Date.now()) return null; return data; }
  catch { return null; }
}
function cookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) { const i = part.indexOf('='); if (i > -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim()); }
  return '';
}
function setSession(res, user) {
  const token = sign({ uid: user.id, exp: Date.now() + SESSION_TTL });
  res.setHeader('Set-Cookie', `eryzzk_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_TTL / 1000}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
}
function clearSession(res) { res.setHeader('Set-Cookie', 'eryzzk_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0'); }
function currentUser(req) {
  const token = unsign(cookie(req, 'eryzzk_session'));
  if (!token) return null;
  const user = readDb().users.find(u => u.id === token.uid);
  return user ? { id: user.id, username: user.username, displayName: user.displayName, role: user.role, createdAt: user.createdAt } : null;
}
function send(res, status, obj) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }
function bodyJson(req) {
  return new Promise((resolve, reject) => {
    let data = ''; req.on('data', chunk => { data += chunk; if (data.length > 20000) { reject(new Error('Ukuran permintaan terlalu besar.')); req.destroy(); } });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { reject(new Error('Format data tidak valid.')); } });
  });
}
const attempts = new Map();
function rateLimited(ip) {
  const now = Date.now(), entry = attempts.get(ip) || { count: 0, start: now };
  if (now - entry.start > 10 * 60 * 1000) { entry.count = 0; entry.start = now; }
  entry.count++; attempts.set(ip, entry); return entry.count > 35;
}
function cleanUser(u) { return { id: u.id, username: u.username, displayName: u.displayName, role: u.role, createdAt: u.createdAt }; }

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname.startsWith('/api/')) {
    if (rateLimited(req.socket.remoteAddress || 'unknown')) return send(res, 429, { error: 'Terlalu banyak permintaan. Coba lagi nanti.' });
    try {
      if (req.method === 'POST' && url.pathname === '/api/register') {
        const { username, displayName, password } = await bodyJson(req);
        const name = String(username || '').trim().toLowerCase();
        const shown = String(displayName || username || '').trim().slice(0, 24);
        if (!/^[a-z0-9_]{3,20}$/.test(name)) return send(res, 400, { error: 'Username 3–20 karakter, hanya huruf, angka, dan garis bawah.' });
        if (name === DEV_USERNAME) return send(res, 409, { error: 'Username tersebut tidak tersedia.' });
        if (typeof password !== 'string' || password.length < 8 || password.length > 128) return send(res, 400, { error: 'Password harus 8–128 karakter.' });
        const db = readDb(); if (db.users.some(u => u.username === name)) return send(res, 409, { error: 'Username sudah digunakan.' });
        const p = hashPassword(password); const user = { id: crypto.randomUUID(), username: name, displayName: shown || name, role: 'member', salt: p.salt, passwordHash: p.hash, createdAt: new Date().toISOString() };
        db.users.push(user); writeDb(db); setSession(res, user); return send(res, 201, { user: cleanUser(user) });
      }
      if (req.method === 'POST' && url.pathname === '/api/login') {
        const { username, password } = await bodyJson(req); const name = String(username || '').trim().toLowerCase();
        const user = readDb().users.find(u => u.username === name);
        if (!user || typeof password !== 'string' || !verifyPassword(password, user)) return send(res, 401, { error: 'Username atau password salah.' });
        setSession(res, user); return send(res, 200, { user: cleanUser(user) });
      }
      if (req.method === 'POST' && url.pathname === '/api/logout') { clearSession(res); return send(res, 200, { ok: true }); }
      if (req.method === 'GET' && url.pathname === '/api/me') { const user = currentUser(req); return send(res, 200, { user }); }
      const user = currentUser(req); if (!user) return send(res, 401, { error: 'Silakan login terlebih dahulu.' });
      if (req.method === 'GET' && url.pathname === '/api/admin/users') {
        if (user.role !== 'developer') return send(res, 403, { error: 'Menu khusus Developer.' });
        return send(res, 200, { users: readDb().users.map(cleanUser) });
      }
      if (req.method === 'PATCH' && url.pathname.startsWith('/api/admin/users/')) {
        if (user.role !== 'developer') return send(res, 403, { error: 'Menu khusus Developer.' });
        const id = decodeURIComponent(url.pathname.split('/').pop()); const data = await bodyJson(req);
        if (!['member', 'developer'].includes(data.role)) return send(res, 400, { error: 'Role tidak valid.' });
        const db = readDb(), target = db.users.find(u => u.id === id); if (!target) return send(res, 404, { error: 'Akun tidak ditemukan.' });
        if (target.username === DEV_USERNAME && data.role !== 'developer') return send(res, 400, { error: 'Akun utama Developer tidak dapat diturunkan.' });
        target.role = data.role; writeDb(db); return send(res, 200, { user: cleanUser(target) });
      }
      return send(res, 404, { error: 'Endpoint tidak ditemukan.' });
    } catch (e) { return send(res, 400, { error: e.message || 'Permintaan gagal.' }); }
  }
  let pathname = decodeURIComponent(url.pathname); if (pathname === '/') pathname = '/index.html';
  const target = path.normalize(path.join(PUBLIC, pathname));
  if (!target.startsWith(PUBLIC)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(target, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const ext = path.extname(target); const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600' }); res.end(data);
  });
});
server.listen(PORT, '0.0.0.0', () => console.log(`ERYZZK Dashboard berjalan di port ${PORT}`));
