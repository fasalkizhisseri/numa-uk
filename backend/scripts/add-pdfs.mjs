#!/usr/bin/env node
// Add every textbook PDF in a folder to DATA_DIR (when there is no old book-index.json).
//   node scripts/add-pdfs.mjs C:\numa-old-data            (dry run – shows what would be added)
//   node scripts/add-pdfs.mjs C:\numa-old-data --apply
// The title is taken from the file name (e.g. "Basic Science Part 1.pdf"). Same PDF twice is skipped.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const args = process.argv.slice(2);
const SRC = args.find(a => !a.startsWith('--'));
const APPLY = args.includes('--apply');
const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');
if (!SRC || !fs.existsSync(SRC)) { console.error('Usage: node scripts/add-pdfs.mjs <folder-with-pdfs> [--apply]'); process.exit(1); }
if (fs.existsSync(path.join(SRC, 'book-index.json'))) console.log('Note: this folder has a book-index.json – scripts/migrate-books.mjs keeps the old book IDs and saved papers. Using simple PDF import anyway.');

const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const pdfs = walk(SRC).filter(f => f.toLowerCase().endsWith('.pdf'));
const idxFile = path.join(DATA_DIR, 'book-index.json');
let idx = { books: [] }; try { idx = JSON.parse(fs.readFileSync(idxFile, 'utf8')); } catch { /* new */ }
if (!Array.isArray(idx.books)) idx.books = [];
const known = new Set(idx.books.map(b => b.sha256).filter(Boolean));
let added = 0, skipped = 0, bad = 0;
if (APPLY) fs.mkdirSync(path.join(DATA_DIR, 'books'), { recursive: true });
for (const f of pdfs.sort()) {
  const bytes = fs.readFileSync(f);
  if (bytes.subarray(0, 5).toString('ascii') !== '%PDF-') { console.log('  NOT A PDF, skipped:', f); bad++; continue; }
  const hash = crypto.createHash('sha256').update(bytes).digest('hex');
  if (known.has(hash)) { console.log('  already added:', path.basename(f)); skipped++; continue; }
  known.add(hash);
  const id = 'book_' + hash.slice(0, 16);
  const title = path.basename(f, path.extname(f)).replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
  console.log(`  ${APPLY ? 'ADD' : 'would add'}: "${title}"  (${(bytes.length / 1048576).toFixed(1)} MB)`);
  if (APPLY) {
    fs.writeFileSync(path.join(DATA_DIR, 'books', `${id}.pdf`), bytes);
    idx.books.push({ id, title, filename: path.basename(f), storagePath: `books/${id}.pdf`, uploadedAt: new Date().toISOString(), status: 'uploaded', sha256: hash, bytes: bytes.length });
  }
  added++;
}
if (APPLY) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(idxFile, JSON.stringify(idx, null, 2)); }
console.log(`\n${APPLY ? 'Done' : 'DRY RUN – add --apply to copy'}: ${added} new, ${skipped} already there, ${bad} not PDF. Data folder: ${DATA_DIR}`);
