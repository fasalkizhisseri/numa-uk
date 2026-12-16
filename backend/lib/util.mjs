// Small helpers shared by the NUMA UK backend. No external dependencies.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export class HttpError extends Error {
  constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; }
}

export function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

// Atomic write: write to a temp file in the same folder, fsync, then rename.
export function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  const fd = fs.openSync(tmp, 'w');
  try { fs.writeSync(fd, JSON.stringify(value, null, 2)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  fs.renameSync(tmp, file);
}

export function sendJson(res, status, body, headers = {}) {
  const text = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(text);
}

export function readBody(req, limitBytes) {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers['content-length'] || 0);
    if (declared > limitBytes) { reject(new HttpError(413, `Request is too large (limit ${Math.round(limitBytes / 1024)} KB).`)); req.resume(); return; }
    const chunks = []; let size = 0; let done = false;
    req.on('data', c => {
      if (done) return;
      size += c.length;
      if (size > limitBytes) { done = true; reject(new HttpError(413, `Request is too large (limit ${Math.round(limitBytes / 1024)} KB).`)); req.resume(); return; }
      chunks.push(c);
    });
    req.on('end', () => { if (!done) { done = true; resolve(Buffer.concat(chunks)); } });
    req.on('error', e => { if (!done) { done = true; reject(e); } });
  });
}

export async function readJsonBody(req, limitBytes) {
  const type = String(req.headers['content-type'] || '');
  if (!type.includes('application/json')) throw new HttpError(415, 'Content-Type must be application/json.');
  const buf = await readBody(req, limitBytes);
  if (!buf.length) return {};
  try { return JSON.parse(buf.toString('utf8')); } catch { throw new HttpError(400, 'Invalid JSON body.'); }
}

// Fixed-window rate limiter kept in memory (good enough for a single instance).
export class RateLimiter {
  constructor(limit, windowMs) { this.limit = limit; this.windowMs = windowMs; this.map = new Map(); }
  check(key) {
    const now = Date.now();
    let e = this.map.get(key);
    if (!e || now >= e.reset) { e = { count: 0, reset: now + this.windowMs }; this.map.set(key, e); }
    if (this.map.size > 5000) for (const [k, v] of this.map) if (now >= v.reset) this.map.delete(k);
    if (e.count >= this.limit) return { ok: false, retryAfter: Math.ceil((e.reset - now) / 1000) };
    e.count++;
    return { ok: true, remaining: this.limit - e.count };
  }
}

// Logger that can never print the OpenAI key, tokens or passwords.
const SECRET_PATTERNS = [/sk-[A-Za-z0-9_\-]{8,}/g, /Bearer\s+[A-Za-z0-9._\-]+/gi];
export function redact(s) {
  let out = String(s);
  const key = process.env.OPENAI_API_KEY;
  if (key && key.length > 6) out = out.split(key).join('[REDACTED]');
  for (const p of SECRET_PATTERNS) out = out.replace(p, '[REDACTED]');
  return out;
}
export const log = {
  info: (...a) => console.log(new Date().toISOString(), redact(a.join(' '))),
  error: (...a) => console.error(new Date().toISOString(), 'ERROR', redact(a.map(x => (x && x.message) ? x.message : x).join(' ')))
};

export function clientIp(req) {
  if (process.env.TRUST_PROXY === '1') {
    const f = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (f) return f;
  }
  return req.socket.remoteAddress || 'unknown';
}

export function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
