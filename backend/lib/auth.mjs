// Accounts and sessions. Passwords: scrypt with per-user salt. Sessions: random
// 256-bit bearer tokens; only their SHA-256 hash is stored on disk.
import crypto from 'node:crypto';
import path from 'node:path';
import { readJson, writeJson, HttpError, sha256 } from './util.mjs';

const SESSION_DAYS = Number(process.env.SESSION_DAYS || 30);
const USERNAME_RE = /^[a-z0-9_.\-]{3,32}$/;

export class Auth {
  constructor(dataDir) {
    this.usersFile = path.join(dataDir, 'users.json');
    this.sessionsFile = path.join(dataDir, 'sessions.json');
  }
  users() { const x = readJson(this.usersFile, { users: [] }); return Array.isArray(x.users) ? x : { users: [] }; }
  sessions() { const x = readJson(this.sessionsFile, { sessions: {} }); return x && x.sessions ? x : { sessions: {} }; }

  static hashPassword(password) {
    const salt = crypto.randomBytes(16);
    const hash = crypto.scryptSync(String(password), salt, 64, { N: 16384, r: 8, p: 1 });
    return `scrypt$16384$${salt.toString('base64')}$${hash.toString('base64')}`;
  }
  static verifyPassword(password, stored) {
    const [alg, n, saltB64, hashB64] = String(stored || '').split('$');
    if (alg !== 'scrypt') return false;
    const expected = Buffer.from(hashB64 || '', 'base64');
    const got = crypto.scryptSync(String(password), Buffer.from(saltB64 || '', 'base64'), expected.length || 64, { N: Number(n) || 16384, r: 8, p: 1 });
    return expected.length > 0 && crypto.timingSafeEqual(expected, got);
  }
  static validatePassword(p) {
    if (typeof p !== 'string' || p.length < 8) throw new HttpError(400, 'Password must be at least 8 characters.');
    if (p.length > 200) throw new HttpError(400, 'Password is too long.');
  }

  createUser({ username, password, role = 'child', displayName = '' }) {
    username = String(username || '').trim().toLowerCase();
    if (!USERNAME_RE.test(username)) throw new HttpError(400, 'Username must be 3–32 characters: a-z, 0-9, _ . -');
    if (!['parent', 'child'].includes(role)) throw new HttpError(400, 'Role must be parent or child.');
    Auth.validatePassword(password);
    const db = this.users();
    if (db.users.some(u => u.username === username)) throw new HttpError(409, 'That username already exists.');
    const user = { id: 'u_' + crypto.randomBytes(8).toString('hex'), username, role, displayName: String(displayName).slice(0, 60), passwordHash: Auth.hashPassword(password), createdAt: new Date().toISOString(), disabled: false };
    db.users.push(user); writeJson(this.usersFile, db);
    return Auth.publicUser(user);
  }
  setPassword(userId, password) {
    Auth.validatePassword(password);
    const db = this.users(); const u = db.users.find(x => x.id === userId);
    if (!u) throw new HttpError(404, 'User not found.');
    u.passwordHash = Auth.hashPassword(password); u.passwordChangedAt = new Date().toISOString();
    writeJson(this.usersFile, db);
    this.revokeUserSessions(userId);
  }
  setDisabled(userId, disabled) {
    const db = this.users(); const u = db.users.find(x => x.id === userId);
    if (!u) throw new HttpError(404, 'User not found.');
    u.disabled = !!disabled; writeJson(this.usersFile, db);
    if (disabled) this.revokeUserSessions(userId);
    return Auth.publicUser(u);
  }
  static publicUser(u) { return { id: u.id, username: u.username, role: u.role, displayName: u.displayName || '', createdAt: u.createdAt, disabled: !!u.disabled }; }

  bootstrapFromEnv() {
    const db = this.users();
    if (db.users.length) return null;
    const u = process.env.ADMIN_USERNAME, p = process.env.ADMIN_PASSWORD;
    if (!u || !p) return null;
    return this.createUser({ username: u, password: p, role: 'parent', displayName: 'Parent' });
  }

  login(username, password) {
    username = String(username || '').trim().toLowerCase();
    const u = this.users().users.find(x => x.username === username);
    // Always spend the scrypt time so response timing does not reveal valid usernames.
    const ok = Auth.verifyPassword(password, u ? u.passwordHash : Auth.dummyHash());
    if (!u || !ok || u.disabled) throw new HttpError(401, 'Incorrect username or password.');
    const token = crypto.randomBytes(32).toString('base64url');
    const s = this.sessions(); const now = Date.now();
    for (const [k, v] of Object.entries(s.sessions)) if (v.expiresAt < now) delete s.sessions[k];
    s.sessions[sha256(token)] = { userId: u.id, createdAt: now, expiresAt: now + SESSION_DAYS * 864e5 };
    writeJson(this.sessionsFile, s);
    return { token, expiresAt: new Date(now + SESSION_DAYS * 864e5).toISOString(), user: Auth.publicUser(u) };
  }
  static dummyHash() { return Auth._dummy || (Auth._dummy = Auth.hashPassword(crypto.randomBytes(12).toString('hex'))); }

  logout(token) {
    if (!token) return;
    const s = this.sessions(); delete s.sessions[sha256(token)]; writeJson(this.sessionsFile, s);
  }
  revokeUserSessions(userId) {
    const s = this.sessions();
    for (const [k, v] of Object.entries(s.sessions)) if (v.userId === userId) delete s.sessions[k];
    writeJson(this.sessionsFile, s);
  }
  userFromRequest(req) {
    const h = String(req.headers.authorization || '');
    const m = h.match(/^Bearer\s+([A-Za-z0-9_\-]{20,200})$/);
    if (!m) return null;
    const sess = this.sessions().sessions[sha256(m[1])];
    if (!sess || sess.expiresAt < Date.now()) return null;
    const u = this.users().users.find(x => x.id === sess.userId);
    if (!u || u.disabled) return null;
    return { ...Auth.publicUser(u), token: m[1] };
  }
}
