// NUMA UK – My World Teen Edition · Cloud backend
// Node.js 20+, no third-party runtime dependencies.
// Keeps the original School Revision API (/api/books, /api/quiz/*) and adds the
// endpoints the existing frontend already calls (/api/login, /api/logout, /api/ai)
// plus cloud backup/sync, admin tools and downloadable content.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpError, sendJson, readBody, readJsonBody, RateLimiter, log, clientIp, readJson, writeJson } from './lib/util.mjs';
import { Auth } from './lib/auth.mjs';
import { OpenAIClient } from './lib/openai.mjs';
import { SchoolRevision, safeName, parseRange } from './lib/quiz.mjs';
import { CloudSync, ContentStore } from './lib/sync.mjs';

loadDotEnv();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VERSION = '2.0.0';
const env = (k, d) => (process.env[k] === undefined || process.env[k] === '' ? d : process.env[k]);
const PORT = Number(env('PORT', 3000));
const DATA_DIR = path.resolve(env('DATA_DIR', './data'));
const MAX_PDF_MB = Number(env('MAX_PDF_MB', 50));
const PUBLIC_DIR = path.join(__dirname, 'public');
const CORS_ORIGINS = env('CORS_ORIGINS', 'https://appassets.androidplatform.net').split(',').map(s => s.trim()).filter(Boolean);
const DAILY_AI_LIMIT = Number(env('DAILY_AI_LIMIT', 200));

fs.mkdirSync(DATA_DIR, { recursive: true });
const ai = new OpenAIClient({ apiKey: process.env.OPENAI_API_KEY, baseUrl: process.env.OPENAI_BASE_URL, model: env('OPENAI_MODEL', 'gpt-4.1-mini'), timeoutMs: Number(env('AI_TIMEOUT_MS', 60000)) });
const auth = new Auth(DATA_DIR);
const school = new SchoolRevision({ dataDir: DATA_DIR, ai, maxPdfMb: MAX_PDF_MB, maxPageSpan: Number(env('MAX_PAGE_SPAN', 30)), generationTimeoutMs: Number(env('QUIZ_TIMEOUT_MS', 360000)), onAiCall: () => reserveAiCall('generate') });
const sync = new CloudSync(DATA_DIR);
const content = new ContentStore(DATA_DIR);
const boot = auth.bootstrapFromEnv();
if (boot) log.info(`created first parent account "${boot.username}" from ADMIN_USERNAME/ADMIN_PASSWORD`);

const limits = {
  login: new RateLimiter(Number(env('LOGIN_PER_15MIN', 10)), 15 * 60e3),
  generate: new RateLimiter(Number(env('QUIZ_GENERATE_PER_HOUR', 10)), 60 * 60e3),
  chat: new RateLimiter(Number(env('AI_CHAT_PER_HOUR', 40)), 60 * 60e3),
  api: new RateLimiter(Number(env('API_PER_MINUTE', 120)), 60e3)
};

// ---- usage counter (persists across restarts so the daily cost cap is real) ----
const USAGE_FILE = path.join(DATA_DIR, 'usage.json');
function usageToday() { const u = readJson(USAGE_FILE, { days: {} }); const d = new Date().toISOString().slice(0, 10); return { u, d, day: u.days[d] || (u.days[d] = { generate: 0, chat: 0, moderation: 0 }) }; }
function reserveAiCall(kind) {
  const { u, d, day } = usageToday();
  const used = day.generate + day.chat;
  if (used >= DAILY_AI_LIMIT) throw new HttpError(429, 'Today’s AI limit for this app has been reached. Saved papers and offline features still work. Try again tomorrow.');
  day[kind] = (day[kind] || 0) + 1;
  const keep = Object.keys(u.days).sort().slice(-60); u.days = Object.fromEntries(keep.map(k => [k, u.days[k]])); u.days[d] = day;
  writeJson(USAGE_FILE, u);
}

// ---- security headers / CORS ----
function baseHeaders(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
  if (req.headers['x-forwarded-proto'] === 'https' || req.socket.encrypted) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  const origin = req.headers.origin;
  if (origin && CORS_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Max-Age', '600');
  }
}

// ---- routing ----
const routes = [];
const route = (method, pattern, opts, handler) => routes.push({ method, pattern, keys: [], ...compile(pattern), opts, handler });
function compile(p) { const keys = []; const re = new RegExp('^' + p.replace(/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$'); return { re, keys }; }
const KB = 1024;

route('GET', '/api/health', { auth: false }, () => {
  let storage = 'ok';
  try { const f = path.join(DATA_DIR, '.health'); fs.writeFileSync(f, String(Date.now())); fs.unlinkSync(f); } catch { storage = 'not-writable'; }
  return { ok: storage === 'ok', service: 'NUMA UK Cloud Backend', version: VERSION, model: ai.model, aiConfigured: ai.configured, storage, books: school.readIndex().books.length, accounts: auth.users().users.length > 0 };
});

route('POST', '/api/login', { auth: false, body: 8 * KB }, ({ req, body }) => {
  const k = clientIp(req) + '|' + String(body.username || '').toLowerCase();
  const rl = limits.login.check(k);
  if (!rl.ok) throw new HttpError(429, `Too many sign-in attempts. Try again in ${Math.ceil(rl.retryAfter / 60)} minutes.`);
  return { ok: true, ...auth.login(body.username, body.password) };
});
route('POST', '/api/logout', { auth: true }, ({ user }) => { auth.logout(user.token); return { ok: true }; });
route('GET', '/api/me', { auth: true }, ({ user }) => ({ ok: true, user: { ...user, token: undefined } }));
route('POST', '/api/account/password', { auth: true, body: 8 * KB }, ({ user, body }) => {
  const full = auth.users().users.find(u => u.id === user.id);
  if (!Auth.verifyPassword(body.currentPassword, full.passwordHash)) throw new HttpError(401, 'Current password is incorrect.');
  auth.setPassword(user.id, body.newPassword); return { ok: true, message: 'Password changed. Please sign in again on your devices.' };
});

// School Revision (original API, now requiring sign-in so strangers cannot spend API credit)
route('GET', '/api/books', { auth: true }, () => ({ books: school.listBooks() }));
route('POST', '/api/quiz/generate', { auth: true, body: 8 * KB }, async ({ user, body }) => {
  // Cache hits are free and are not rate-limited.
  let hit = null;
  if (!body.newSet) try { hit = school.findCached(body.bookId, parseRange(body.pages, school.maxPageSpan), Number(body.count)); } catch { /* validated below */ }
  if (hit) return { ok: true, cached: true, key: hit.key, ...hit.record };
  const rl = limits.generate.check(user.id);
  if (!rl.ok) throw new HttpError(429, `You have generated many new papers this hour. Try again in ${Math.ceil(rl.retryAfter / 60)} minutes, or open a saved paper.`);
  return { ok: true, ...(await school.generate(body)) };
});
route('GET', '/api/quiz/saved', { auth: true }, () => ({ quizzes: school.savedList() }));
route('GET', '/api/quiz/paper', { auth: true }, ({ url }) => school.paper(url.searchParams.get('key') || ''));
// Grading is deterministic and local: no OpenAI call and no API cost.
route('POST', '/api/quiz/grade', { auth: true, body: 512 * KB }, ({ body }) => school.grade(body || {}));

route('POST', '/api/books/upload', { auth: 'parent', raw: true }, async ({ req, url }) => {
  if (!String(req.headers['content-type'] || '').startsWith('application/pdf')) throw new HttpError(415, 'Send the PDF bytes with Content-Type: application/pdf.');
  const bytes = await readBody(req, MAX_PDF_MB * 1024 * 1024);
  const filename = safeName(url.searchParams.get('filename') || 'textbook.pdf');
  return { ok: true, book: school.addBook({ title: url.searchParams.get('title') || filename, filename, bytes }) };
});

// NUMA AI mentor (called by the existing "NUMA AI · Personal Mentor" page)
const AI_MODES = {
  tutor: 'Act as a patient school tutor. Teach step by step, check understanding with a small question.',
  quiz: 'Run a short quiz, one question at a time, then give the answer and a brief explanation.',
  english: 'Act as a friendly English speaking and vocabulary coach with short practice tasks.',
  knowledge: 'Share one fascinating, accurate fact and explain it simply.',
  study: 'Help make a realistic, balanced study plan with breaks.',
  growth: 'Act as a positive growth coach: one small achievable goal, kind and practical.'
};
const SYSTEM = `You are NUMA AI, a warm, encouraging learning mentor inside the "NUMA UK – My World Teen Edition" app, used by a school student (about 11–16 years old) in Kerala, India.
- Reply in the language the student uses (English or Malayalam). Keep answers short, clear and age-appropriate.
- Help the student learn; for homework, guide with hints and steps rather than only giving final answers.
- Never ask for or store personal details (full name, address, school name, phone, photos, passwords).
- No romantic, sexual, violent, hateful or dangerous content. Politely refuse and redirect.
- If the student mentions self-harm, abuse, bullying or feeling unsafe: respond kindly, encourage talking to a parent or trusted adult now, and mention Childline India 1098 and Tele-MANAS 14416 (free, 24x7). In danger, call 112.
- Do not give medical, legal or financial instructions; suggest asking a trusted adult or professional.
- If you are not sure about a fact, say so.`;
route('POST', '/api/ai', { auth: true, body: 64 * KB }, async ({ user, body }) => {
  const msg = String(body.message || '').trim();
  if (!msg) throw new HttpError(400, 'Type a message first.');
  if (msg.length > 2000) throw new HttpError(400, 'Message is too long (max 2000 characters).');
  const rl = limits.chat.check(user.id);
  if (!rl.ok) throw new HttpError(429, `Let’s take a short break — try again in ${Math.ceil(rl.retryAfter / 60)} minutes.`);
  const mode = AI_MODES[body.mode] ? body.mode : 'tutor';
  const history = (Array.isArray(body.history) ? body.history : []).slice(-10)
    .filter(h => h && ['user', 'assistant'].includes(h.role) && typeof h.content === 'string')
    .map(h => ({ role: h.role, content: h.content.slice(0, 2000) }));
  reserveAiCall('chat');
  if (await ai.flagged(msg)) return { ok: true, answer: 'I can’t help with that topic here. If something is worrying you, please talk to a parent or a trusted adult. You can also call Childline 1098 or Tele-MANAS 14416 (free, 24×7). / ഈ വിഷയത്തിൽ ഇവിടെ സഹായിക്കാൻ കഴിയില്ല. എന്തെങ്കിലും വിഷമം ഉണ്ടെങ്കിൽ അച്ഛനമ്മമാരോടോ വിശ്വസിക്കുന്ന മുതിർന്നവരോടോ സംസാരിക്കൂ. Childline 1098, Tele-MANAS 14416.', moderated: true };
  const answer = await ai.respond({ instructions: SYSTEM + '\nMode: ' + AI_MODES[mode], input: [...history, { role: 'user', content: msg }], maxOutputTokens: 900 });
  return { ok: true, answer: answer || 'Sorry, I could not answer that. Please try again.' };
});

// Cloud backup & sync
route('GET', '/api/sync', { auth: true }, ({ user }) => ({ ok: true, ...sync.current(user.id) }));
route('PUT', '/api/sync', { auth: true, body: Number(env('SYNC_MAX_KB', 8192)) * KB }, ({ user, body }) => ({ ok: true, ...sync.put(user.id, body) }));
route('GET', '/api/sync/snapshots', { auth: true }, ({ user }) => ({ ok: true, snapshots: sync.snapshots(user.id) }));
route('GET', '/api/sync/snapshots/:version', { auth: true }, ({ user, params }) => ({ ok: true, ...sync.snapshot(user.id, params.version) }));

// Downloadable learning packs
route('GET', '/api/content', { auth: true }, () => ({ ok: true, packs: content.list() }));
route('GET', '/api/content/:id', { auth: true }, ({ params }) => ({ ok: true, pack: content.get(params.id) }));

// Parent / administrator tools
route('GET', '/api/admin/users', { auth: 'parent' }, () => ({ ok: true, users: auth.users().users.map(Auth.publicUser) }));
route('POST', '/api/admin/users', { auth: 'parent', body: 8 * KB }, ({ body }) => ({ ok: true, user: auth.createUser(body) }));
route('POST', '/api/admin/users/:id/password', { auth: 'parent', body: 8 * KB }, ({ params, body }) => { auth.setPassword(params.id, body.password); return { ok: true }; });
route('POST', '/api/admin/users/:id/disable', { auth: 'parent', body: 8 * KB }, ({ params, body, user }) => {
  if (params.id === user.id) throw new HttpError(400, 'You cannot disable your own account.');
  return { ok: true, user: auth.setDisabled(params.id, body.disabled !== false) };
});
route('GET', '/api/admin/books/verify', { auth: 'parent' }, () => { const r = school.verifyBooks(); return { ok: r.every(b => b.validPdf), total: r.length, missing: r.filter(b => !b.validPdf).length, books: r }; });
route('GET', '/api/admin/usage', { auth: 'parent' }, () => ({ ok: true, dailyLimit: DAILY_AI_LIMIT, days: readJson(USAGE_FILE, { days: {} }).days }));

// ---- static frontend ----
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };
function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(PUBLIC_DIR, '.' + rel);
  const inside = file.startsWith(PUBLIC_DIR + path.sep);
  const target = inside && fs.existsSync(file) && fs.statSync(file).isFile() ? file : path.join(PUBLIC_DIR, 'index.html');
  if (!fs.existsSync(target)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('NUMA UK frontend is not installed in backend/public.'); return; }
  const ext = path.extname(target);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' || target.endsWith('sw.js') ? 'no-cache' : 'public, max-age=3600' });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(target).pipe(res);
}

// ---- server ----
export const server = http.createServer(async (req, res) => {
  const started = Date.now();
  let url;
  try { url = new URL(req.url, 'http://local'); } catch { res.writeHead(400); return res.end(); }
  baseHeaders(req, res);
  res.on('finish', () => { if (url.pathname.startsWith('/api/')) log.info(`${req.method} ${url.pathname} ${res.statusCode} ${Date.now() - started}ms`); });
  try {
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    if (!url.pathname.startsWith('/api/')) {
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Method not allowed.');
      return serveStatic(req, res, url);
    }
    const ip = clientIp(req);
    const rl = limits.api.check(ip);
    if (!rl.ok) throw new HttpError(429, 'Too many requests. Please slow down.');
    let match = null, params = {};
    for (const r of routes) {
      const m = url.pathname.match(r.re);
      if (m && r.method === req.method) { match = r; r.keys.forEach((k, i) => params[k] = decodeURIComponent(m[i + 1])); break; }
    }
    if (!match) throw new HttpError(404, 'API endpoint not found.');
    let user = null;
    if (match.opts.auth) {
      user = auth.userFromRequest(req);
      if (!user) throw new HttpError(401, 'Please sign in to your NUMA account (My World → Cloud account).');
      if (match.opts.auth === 'parent' && user.role !== 'parent') throw new HttpError(403, 'Only a parent account can do this.');
    }
    let body = {};
    if (match.opts.body) body = await readJsonBody(req, match.opts.body);
    else if (!match.opts.raw && req.method !== 'GET') await readBody(req, 1024).catch(() => { throw new HttpError(413, 'Unexpected request body.'); });
    const out = await match.handler({ req, res, url, params, body, user });
    if (!res.headersSent) sendJson(res, 200, out);
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (status >= 500) log.error(`${req.method} ${url.pathname}`, e);
    const extra = e instanceof HttpError ? e.extra : {};
    if (!res.headersSent) sendJson(res, status, { error: status === 500 ? 'Unexpected server error. Please try again.' : e.message, ...extra }, status === 429 ? { 'Retry-After': '60' } : {});
  }
});
server.requestTimeout = 240000;
server.headersTimeout = 30000;

if (process.env.NUMA_NO_LISTEN !== '1') {
  server.listen(PORT, () => log.info(`NUMA UK cloud backend v${VERSION} on :${PORT}; data=${DATA_DIR}; model=${ai.model}; ai=${ai.configured ? 'configured' : 'NOT configured'}`));
}
export { ai, school, auth };

function loadDotEnv() {
  // Tiny .env reader for local development only. In the cloud use real secrets.
  try {
    const f = path.join(path.dirname(fileURLToPath(import.meta.url)), '.env');
    if (!fs.existsSync(f)) return;
    for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch { /* ignore */ }
}
