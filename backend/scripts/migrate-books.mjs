#!/usr/bin/env node
// Migrate the EXISTING textbooks (book-index.json + real PDF files) and the saved question
// bank from the old NUMA backend into the cloud DATA_DIR. Nothing is deleted; duplicates are
// only marked. Dry-run by default – add --apply to write.
//
//   node scripts/migrate-books.mjs --from /path/to/old-backend-data [--pdf-dir /more/pdfs] [--to /var/data] [--apply]
//
// --from     folder that contains the old book-index.json (usually the old backend's ./data)
// --pdf-dir  extra folder(s) to search for PDFs (repeatable), e.g. where old storagePath pointed
// --to       target DATA_DIR (default: $DATA_DIR or ./data)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const many = (k) => args.flatMap((a, i) => (a === k ? [args[i + 1]] : [])).filter(Boolean);
const FROM = opt('--from') && path.resolve(opt('--from'));
const TO = path.resolve(opt('--to') || process.env.DATA_DIR || './data');
const PDF_DIRS = many('--pdf-dir').map(p => path.resolve(p));
const APPLY = args.includes('--apply');

if (!FROM) { console.error('Usage: node scripts/migrate-books.mjs --from <old-data-folder> [--pdf-dir <dir>] [--to <DATA_DIR>] [--apply]'); process.exit(1); }
const oldIndexFile = fs.existsSync(path.join(FROM, 'book-index.json')) ? path.join(FROM, 'book-index.json') : null;
if (!oldIndexFile) { console.error(`STOP: ${FROM}/book-index.json was not found. Export it from the old backend first. No books were migrated.`); process.exit(2); }

const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const base = p => String(p || '').split(/[\\/]/).pop();
const safeId = id => String(id).replace(/[^A-Za-z0-9_.\-]/g, '_');

const oldIdx = readJson(oldIndexFile, null);
const oldBooks = Array.isArray(oldIdx) ? oldIdx : (oldIdx && Array.isArray(oldIdx.books) ? oldIdx.books : null);
if (!oldBooks) { console.error('STOP: old book-index.json has no "books" array.'); process.exit(2); }

const targetIndexFile = path.join(TO, 'book-index.json');
const target = readJson(targetIndexFile, { books: [] });
if (!Array.isArray(target.books)) target.books = [];
const byId = new Map(target.books.map(b => [b.id, b]));
const bySha = new Map(target.books.filter(b => b.sha256).map(b => [b.sha256, b.id]));
const report = { startedAt: new Date().toISOString(), from: FROM, to: TO, apply: APPLY, books: [], missing: [], duplicates: [], sameTitle: [], questionBank: null };

function findPdf(b) {
  const names = [base(b.storagePath), `${b.id}.pdf`, base(b.filename)].filter(Boolean);
  const cands = [];
  if (b.storagePath) { cands.push(path.resolve(FROM, b.storagePath)); cands.push(path.resolve(FROM, '..', b.storagePath)); }
  for (const dir of [FROM, path.join(FROM, 'books'), ...PDF_DIRS]) for (const n of names) cands.push(path.join(dir, n));
  for (const c of cands) {
    try {
      if (!fs.statSync(c).isFile()) continue;
      const fd = fs.openSync(c, 'r'); const h = Buffer.alloc(5); fs.readSync(fd, h, 0, 5, 0); fs.closeSync(fd);
      if (h.toString('ascii') === '%PDF-') return c;
    } catch { /* try next */ }
  }
  return null;
}

if (APPLY) {
  const bk = path.join(TO, 'backups', 'pre-migration-' + new Date().toISOString().replace(/[:.]/g, '-'));
  fs.mkdirSync(bk, { recursive: true });
  for (const f of ['book-index.json', 'saved-question-bank.json']) if (fs.existsSync(path.join(TO, f))) fs.copyFileSync(path.join(TO, f), path.join(bk, f));
  fs.copyFileSync(oldIndexFile, path.join(bk, 'source-book-index.json'));
  report.backup = bk;
  fs.mkdirSync(path.join(TO, 'books'), { recursive: true });
}

const titles = new Map();
for (const b of oldBooks) {
  if (!b || !b.id) { report.books.push({ id: null, status: 'skipped: entry without id' }); continue; }
  const id = safeId(b.id);
  const src = findPdf(b);
  const entry = { ...b, id: b.id, originalStoragePath: b.storagePath || null };
  const t = String(b.title || b.filename || '').trim().toLowerCase();
  if (t) { if (titles.has(t)) report.sameTitle.push({ id: b.id, title: b.title, sameAs: titles.get(t) }); else titles.set(t, b.id); }
  if (!src) {
    entry.status = 'pdf_missing';
    report.missing.push({ id: b.id, title: b.title, storagePath: b.storagePath || null });
    report.books.push({ id: b.id, title: b.title, status: 'PDF NOT FOUND – entry kept, subject will show a clear error until the PDF is added' });
    if (!byId.has(b.id)) { byId.set(b.id, entry); target.books.push(entry); }
    continue;
  }
  const bytes = fs.readFileSync(src);
  const hash = sha(bytes);
  const rel = path.posix.join('books', `${id}.pdf`);
  entry.storagePath = rel; entry.sha256 = hash; entry.bytes = bytes.length; entry.migratedAt = new Date().toISOString(); entry.status = 'uploaded';
  if (bySha.has(hash) && bySha.get(hash) !== b.id) { entry.duplicateOf = bySha.get(hash); report.duplicates.push({ id: b.id, title: b.title, duplicateOf: entry.duplicateOf }); }
  else bySha.set(hash, b.id);
  if (APPLY) {
    const dest = path.join(TO, rel);
    if (!fs.existsSync(dest)) fs.copyFileSync(src, dest);
    else if (sha(fs.readFileSync(dest)) !== hash) { const alt = dest.replace(/\.pdf$/, `-${hash.slice(0, 8)}.pdf`); fs.copyFileSync(src, alt); entry.storagePath = path.posix.join('books', path.basename(alt)); }
  }
  const existing = byId.get(b.id);
  if (existing) Object.assign(existing, entry); else { byId.set(b.id, entry); target.books.push(entry); }
  report.books.push({ id: b.id, title: b.title, status: 'ok', source: src, bytes: bytes.length, ...(entry.duplicateOf ? { duplicateOf: entry.duplicateOf } : {}) });
}

// Saved question bank: merge, never overwrite existing keys.
const oldBank = readJson(path.join(FROM, 'saved-question-bank.json'), null);
if (oldBank && oldBank.quizzes) {
  const bankFile = path.join(TO, 'saved-question-bank.json');
  const bank = readJson(bankFile, { quizzes: {} });
  let added = 0;
  for (const [k, v] of Object.entries(oldBank.quizzes)) if (!bank.quizzes[k]) { bank.quizzes[k] = v; added++; }
  report.questionBank = { source: Object.keys(oldBank.quizzes).length, added };
  if (APPLY) fs.writeFileSync(bankFile, JSON.stringify(bank, null, 2));
}

if (APPLY) {
  fs.writeFileSync(targetIndexFile + '.tmp', JSON.stringify(target, null, 2)); fs.renameSync(targetIndexFile + '.tmp', targetIndexFile);
  fs.writeFileSync(path.join(TO, 'migration-report.json'), JSON.stringify(report, null, 2));
}
const ok = report.books.filter(b => b.status === 'ok').length;
console.log(`\n${APPLY ? 'MIGRATED' : 'DRY RUN (nothing written; add --apply)'}  from ${FROM}  to ${TO}`);
console.log(`Books in old index: ${oldBooks.length} · PDFs found: ${ok} · PDFs missing: ${report.missing.length} · duplicate PDFs: ${report.duplicates.length} · same titles: ${report.sameTitle.length}`);
if (report.questionBank) console.log(`Saved papers: ${report.questionBank.source} in source, ${report.questionBank.added} new`);
for (const m of report.missing) console.log(`  MISSING PDF: ${m.id}  “${m.title}”  (old storagePath: ${m.storagePath})`);
for (const d of report.duplicates) console.log(`  DUPLICATE:   ${d.id} is the same PDF as ${d.duplicateOf} (kept, not deleted)`);
if (APPLY) console.log(`Backup of previous files: ${report.backup}\nReport: ${path.join(TO, 'migration-report.json')}`);
process.exit(report.missing.length ? 3 : 0);
