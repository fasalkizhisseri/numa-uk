// Shows how many pages each textbook PDF has (no internet, no OpenAI, free).
//   node scripts/count-pages.mjs                 -> books already added to the app (DATA_DIR)
//   node scripts/count-pages.mjs C:\numa-old-data -> every PDF in a folder
// Note: this is the PDF page count. Printed page numbers in the book may start later
// (cover, contents pages), so the last printed page can be a little smaller.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DATA_DIR = process.env.DATA_DIR || (process.platform === 'win32' ? 'C:\\numa-data' : './data');
const arg = process.argv[2];

function countPages(file) {
  const buf = fs.readFileSync(file);
  const raw = buf.toString('latin1');
  const texts = [raw];
  // Many PDFs hide page objects inside compressed object streams – unpack those.
  const re = /\/Type\s*\/ObjStm[\s\S]{0,400}?stream\r?\n/g;
  let m;
  while ((m = re.exec(raw))) {
    const start = m.index + m[0].length;
    const end = raw.indexOf('endstream', start);
    if (end < 0) continue;
    try { texts.push(zlib.inflateSync(buf.subarray(start, end)).toString('latin1')); }
    catch { try { texts.push(zlib.inflateRawSync(buf.subarray(start + 2, end)).toString('latin1')); } catch { /* skip */ } }
  }
  let maxCount = 0, leaves = 0;
  for (const t of texts) {
    for (const c of t.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)|\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g)) {
      maxCount = Math.max(maxCount, Number(c[1] || c[2]));
    }
    leaves += (t.match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length;
  }
  return maxCount || leaves;
}

let list;
if (arg) {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  list = walk(arg).filter(f => f.toLowerCase().endsWith('.pdf')).sort().map(f => ({ title: path.basename(f, path.extname(f)), file: f }));
} else {
  const idx = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'book-index.json'), 'utf8'));
  list = (idx.books || []).filter(b => b.storagePath).map(b => ({ title: b.title || b.id, file: path.join(DATA_DIR, b.storagePath) }));
}

const rows = [];
for (const b of list) {
  let pages = '?';
  try { pages = countPages(b.file) || '?'; } catch (e) { pages = 'missing'; }
  const mb = fs.existsSync(b.file) ? (fs.statSync(b.file).size / 1048576).toFixed(1) : '-';
  rows.push({ title: b.title, pages, mb });
}
const w = Math.max(10, ...rows.map(r => r.title.length));
console.log('\n' + 'Book'.padEnd(w) + '  Pages   MB');
console.log('-'.repeat(w + 14));
for (const r of rows) console.log(r.title.padEnd(w) + '  ' + String(r.pages).padStart(5) + '  ' + String(r.mb).padStart(5) + (Number(r.mb) > 50 ? '  (over 50 MB)' : ''));
console.log(`\n${rows.length} PDF(s). Pages = PDF pages; printed page numbers may differ by a few.\n`);
