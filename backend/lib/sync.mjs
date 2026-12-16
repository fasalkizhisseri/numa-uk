// Per-user cloud backup with version numbers (optimistic concurrency) and snapshots.
import fs from 'node:fs';
import path from 'node:path';
import { readJson, writeJson, HttpError } from './util.mjs';

const KEEP_SNAPSHOTS = Number(process.env.SYNC_KEEP_SNAPSHOTS || 20);

export class CloudSync {
  constructor(dataDir) { this.root = path.join(dataDir, 'userdata'); }
  dir(userId) {
    if (!/^u_[a-f0-9]{16}$/.test(userId)) throw new HttpError(400, 'Bad user id.');
    return path.join(this.root, userId);
  }
  current(userId) { return readJson(path.join(this.dir(userId), 'current.json'), { version: 0, updatedAt: null, payload: null }); }

  put(userId, { baseVersion, payload, deviceId, force }) {
    if (!payload || typeof payload !== 'object' || !payload.world || typeof payload.world !== 'object') throw new HttpError(400, 'Backup payload must contain the app data.');
    if (!Array.isArray(payload.world.diary)) throw new HttpError(400, 'Backup payload is not NUMA app data.');
    const cur = this.current(userId);
    if (!force && Number(baseVersion || 0) !== cur.version) {
      throw new HttpError(409, 'The cloud copy was changed from another device.', { conflict: true, serverVersion: cur.version, serverUpdatedAt: cur.updatedAt, serverDevice: cur.deviceId || null });
    }
    const next = { version: cur.version + 1, updatedAt: new Date().toISOString(), deviceId: String(deviceId || '').slice(0, 64), payload };
    const d = this.dir(userId);
    writeJson(path.join(d, 'current.json'), next);
    const snapDir = path.join(d, 'snapshots');
    writeJson(path.join(snapDir, `v${String(next.version).padStart(6, '0')}.json`), next);
    const snaps = fs.readdirSync(snapDir).filter(f => f.endsWith('.json')).sort();
    for (const f of snaps.slice(0, Math.max(0, snaps.length - KEEP_SNAPSHOTS))) fs.unlinkSync(path.join(snapDir, f));
    return { version: next.version, updatedAt: next.updatedAt };
  }
  snapshots(userId) {
    const snapDir = path.join(this.dir(userId), 'snapshots');
    if (!fs.existsSync(snapDir)) return [];
    return fs.readdirSync(snapDir).filter(f => /^v\d{6}\.json$/.test(f)).sort().reverse().map(f => {
      const s = readJson(path.join(snapDir, f), {});
      const w = (s.payload && s.payload.world) || {};
      return { version: s.version, updatedAt: s.updatedAt, deviceId: s.deviceId || null, diaryEntries: Array.isArray(w.diary) ? w.diary.length : 0, stars: w.stars || 0 };
    });
  }
  snapshot(userId, version) {
    const v = Number(version);
    if (!Number.isInteger(v) || v < 1) throw new HttpError(400, 'Bad version.');
    const f = path.join(this.dir(userId), 'snapshots', `v${String(v).padStart(6, '0')}.json`);
    const s = readJson(f, null);
    if (!s) throw new HttpError(404, 'That backup version no longer exists.');
    return s;
  }
}

// Optional downloadable learning packs placed by the administrator in DATA_DIR/content.
export class ContentStore {
  constructor(dataDir) { this.dir = path.join(dataDir, 'content'); fs.mkdirSync(this.dir, { recursive: true }); }
  list() {
    const idx = readJson(path.join(this.dir, 'index.json'), { packs: [] });
    return (Array.isArray(idx.packs) ? idx.packs : []).map(p => ({ id: p.id, title: p.title, description: p.description || '', version: p.version || 1, language: p.language || 'en' }));
  }
  get(id) {
    if (!/^[a-z0-9_\-]{1,64}$/i.test(String(id))) throw new HttpError(400, 'Bad content id.');
    const pack = readJson(path.join(this.dir, `${id}.json`), null);
    if (!pack) throw new HttpError(404, 'Content pack not found.');
    return pack;
  }
}
