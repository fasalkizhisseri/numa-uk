// School Revision: textbook index, saved question bank, AI generation, grading.
// Behaviour follows the original server.mjs and the cloud build brief.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { readJson, writeJson, HttpError, sha256, log } from './util.mjs';

const require = createRequire(import.meta.url);
export const Grader = require('./grader.cjs');

export function safeName(n) {
  const b = path.basename(String(n || 'textbook.pdf')).replace(/[^\w.\-() ]/g, '_');
  return b.toLowerCase().endsWith('.pdf') ? b : b + '.pdf';
}
export function publicBook(b) {
  return { id: b.id, title: b.title || b.filename || 'Textbook', filename: b.filename || '', uploadedAt: b.uploadedAt || null, ...(b.pageCount ? { pageCount: b.pageCount } : {}), ...(b.duplicateOf ? { duplicateOf: b.duplicateOf } : {}) };
}
// Same key format as the original server so an existing saved-question-bank.json keeps working.
// Number of pages in a PDF (no library): reads the page tree, also inside compressed object streams.
export function pdfPageCount(buf) {
  const raw = buf.toString('latin1'); const texts = [raw];
  const re = /\/Type\s*\/ObjStm[\s\S]{0,400}?stream\r?\n/g; let m;
  while ((m = re.exec(raw))) {
    const start = m.index + m[0].length, end = raw.indexOf('endstream', start);
    if (end < 0) continue;
    try { texts.push(zlib.inflateSync(buf.subarray(start, end)).toString('latin1')); } catch { /* skip */ }
  }
  let maxCount = 0, leaves = 0;
  for (const t of texts) {
    for (const c of t.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)|\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g)) maxCount = Math.max(maxCount, Number(c[1] || c[2]));
    leaves += (t.match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length;
  }
  return maxCount || leaves;
}
export function quizKey(bookId, pages, count, language = 'English') {
  return [bookId, String(pages).replace(/\s/g, ''), count, language].join('::');
}
export function parseRange(raw, maxSpan) {
  const s = String(raw || '').trim();
  const m = s.match(/^(\d{1,4})\s*[-–—]\s*(\d{1,4})$/);
  if (!m) throw new HttpError(400, 'Enter a page range, for example 10-20.');
  const a = Number(m[1]), b = Number(m[2]);
  if (a < 1 || b < a) throw new HttpError(400, 'The first page must be 1 or more and not larger than the last page.');
  if (b - a + 1 > maxSpan) throw new HttpError(400, `Please choose at most ${maxSpan} pages at a time.`);
  return { start: a, end: b, text: `${a}-${b}`, legacyText: s.replace(/\s/g, '') };
}

export const ALLOWED_COUNTS = [10, 20, 30, 50];
const STOP = new Set('the and for are was were which what who whom whose this that with from into what when where why how does did has have had its their there than then them they you your our not but can will would should could about between under over also only very more most less such each other any all some one two three four five true false following given statement'.split(' '));
function sigWords(q) { return new Set(Grader.normalize(q).split(' ').filter(w => /^\d+$/.test(w) || (w.length > 2 && !STOP.has(w)))); }
// Two questions count as the same if their text matches, or (for longer questions) they share most of their key words.
export function similarQuestion(a, b) {
  if (Grader.normalize(a) === Grader.normalize(b)) return true;
  const x = sigWords(a), y = sigWords(b);
  if (x.size < 4 || y.size < 4) return false;
  let both = 0; for (const w of x) if (y.has(w)) both++;
  return both / (x.size + y.size - both) >= 0.7;
}
function rangeOf(pages) { const m = String(pages || '').match(/(\d+)\D+(\d+)/); return m ? [Number(m[1]), Number(m[2])] : null; }

function parseModelJson(s) {
  const t = String(s || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { return JSON.parse(t); } catch { throw new HttpError(502, 'The AI returned an unreadable answer. Please try again.'); }
}

// Validate and normalise one AI question. Throws on anything unusable.
export function normaliseQuestion(q, i, range) {
  if (!q || typeof q !== 'object') throw new Error(`question ${i + 1} is empty`);
  const question = String(q.question || '').trim();
  if (!question) throw new Error(`question ${i + 1} has no text`);
  const type = Grader.questionType(q);
  let options = Array.isArray(q.options) ? q.options.map(o => (typeof o === 'string' ? o : String(o && (o.text || o.label) || ''))).map(s => s.trim()).filter(Boolean) : [];
  let answer = q.answer;
  if (type === 'mcq') {
    if (options.length < 2) throw new Error(`question ${i + 1} is MCQ without options`);
    const k = Grader.optionIndex(options, answer);
    if (k < 0) throw new Error(`question ${i + 1}: answer is not one of the options`);
    answer = options[k];
  } else if (type === 'true_false') {
    const b = Grader.toBool(answer);
    if (b === null) throw new Error(`question ${i + 1}: true/false answer missing`);
    options = ['True', 'False']; answer = b ? 'True' : 'False';
  } else {
    options = []; answer = String(answer == null ? '' : answer).trim();
    if (!answer) throw new Error(`question ${i + 1}: answer missing`);
  }
  const source_note = String(q.source_note || q.source || '').trim();
  const pagesCited = (source_note.match(/\d{1,4}/g) || []).map(Number);
  if (!pagesCited.length) throw new Error(`question ${i + 1}: no printed page in source_note`);
  if (!pagesCited.some(p => p >= range.start && p <= range.end)) throw new Error(`question ${i + 1} cites page ${pagesCited.join(',')} outside ${range.text}`);
  return { id: q.id ? String(q.id) : `q${i + 1}`, type, question, options, answer: String(answer), explanation: String(q.explanation || '').trim(), chapter: String(q.chapter || '').trim(), source_note,
    ...(isImportant(q.important) ? { important: true, why_important: String(q.why_important || '').trim().slice(0, 140) } : {}) };
}
function isImportant(v) { return v === true || /^(true|yes|high)$/i.test(String(v || '').trim()); }

export class SchoolRevision {
  constructor({ dataDir, ai, maxPdfMb, maxPageSpan, generationTimeoutMs, onAiCall }) {
    this.onAiCall = onAiCall || (() => {});
    this.dataDir = dataDir; this.ai = ai; this.maxPdfMb = maxPdfMb; this.maxPageSpan = maxPageSpan; this.generationTimeoutMs = generationTimeoutMs;
    this.indexFile = path.join(dataDir, 'book-index.json');
    this.bookDir = path.join(dataDir, 'books');
    this.bankFile = path.join(dataDir, 'saved-question-bank.json');
    fs.mkdirSync(this.bookDir, { recursive: true });
    this.inflight = new Map();
  }
  readIndex() { const x = readJson(this.indexFile, { books: [] }); return x && Array.isArray(x.books) ? x : { books: [] }; }
  readBank() { const x = readJson(this.bankFile, { quizzes: {} }); return x && x.quizzes ? x : { quizzes: {} }; }
  listBooks() {
    // Count each PDF's pages once and remember it in the index.
    const idx = this.readIndex(); let changed = false;
    for (const b of idx.books) {
      if (b.hidden || b.pageCount !== undefined || !b.storagePath) continue;
      try { b.pageCount = pdfPageCount(fs.readFileSync(path.join(this.dataDir, b.storagePath))) || 0; changed = true; } catch { /* PDF missing */ }
    }
    if (changed) writeJson(this.indexFile, idx);
    return idx.books.filter(b => !b.hidden).map(publicBook);
  }

  pdfPath(book) {
    const c = [];
    if (book.storagePath) {
      const p = path.resolve(this.dataDir, book.storagePath);
      if (p.startsWith(path.resolve(this.dataDir) + path.sep)) c.push(p);
    }
    c.push(path.join(this.bookDir, `${book.id}.pdf`));
    return c.find(x => fs.existsSync(x)) || null;
  }
  verifyBooks() {
    return this.readIndex().books.map(b => {
      const p = this.pdfPath(b);
      let ok = false, bytes = 0;
      if (p) { const fd = fs.openSync(p, 'r'); const head = Buffer.alloc(5); fs.readSync(fd, head, 0, 5, 0); fs.closeSync(fd); ok = head.toString('ascii') === '%PDF-'; bytes = fs.statSync(p).size; }
      return { id: b.id, title: b.title, pdfPresent: !!p, validPdf: ok, bytes, duplicateOf: b.duplicateOf || null };
    });
  }
  pdfInput(book) {
    const p = this.pdfPath(book);
    // Unlike the original, there is no silent re-download from OpenAI: the brief requires the
    // real PDFs on the persistent volume. A missing file is reported clearly instead.
    if (!p) throw new HttpError(409, `The PDF for “${book.title}” is not in cloud storage yet. Run the book migration (docs/MIGRATION) before using this subject.`);
    const bytes = fs.readFileSync(p);
    if (bytes.subarray(0, 5).toString('ascii') !== '%PDF-') throw new HttpError(409, `The stored file for “${book.title}” is not a valid PDF.`);
    if (bytes.length > this.maxPdfMb * 1024 * 1024) throw new HttpError(413, `The PDF for “${book.title}” is larger than ${this.maxPdfMb} MB.`);
    const file = { type: 'input_file', filename: safeName(book.filename || book.title), file_data: `data:application/pdf;base64,${bytes.toString('base64')}` };
    // "low" page images use far fewer tokens (text is still read in full); set PDF_DETAIL=auto or high to change.
    const detail = process.env.PDF_DETAIL || 'low';
    if (detail !== 'none') file.detail = detail;
    return file;
  }

  findCached(bookId, range, n) {
    const bank = this.readBank();
    const key = quizKey(bookId, range.text, n);
    if (bank.quizzes[key]) return { key, record: bank.quizzes[key] };
    const legacy = quizKey(bookId, range.legacyText, n); // e.g. "10–20" saved by the old server
    if (bank.quizzes[legacy]) return { key: legacy, record: bank.quizzes[legacy] };
    return null;
  }

  // Questions already saved for this book on pages that overlap the range (all sets).
  existingQuestions(bookId, range) {
    const out = [];
    for (const q of Object.values(this.readBank().quizzes)) {
      const r = rangeOf(q.pages);
      if (q.bookId !== bookId || !r || r[1] < range.start || r[0] > range.end) continue;
      for (const x of q.questions || []) if (x && x.question) out.push(String(x.question));
    }
    return out;
  }

  async generate({ bookId, pages, count, newSet }) {
    if (!bookId) throw new HttpError(400, 'Select a subject/textbook.');
    const range = parseRange(pages, this.maxPageSpan);
    const n = Number(count);
    if (!ALLOWED_COUNTS.includes(n)) throw new HttpError(400, 'Question count must be ' + ALLOWED_COUNTS.join(', ') + '.');
    const book = this.readIndex().books.find(b => b.id === bookId);
    if (!book) throw new HttpError(404, 'Subject not found in the existing textbook list.');
    let key = quizKey(bookId, range.text, n), set = 1;
    if (newSet) {
      // "New set": another paper for the same pages, keyed ...::set2, ...::set3
      const bank = this.readBank();
      if (bank.quizzes[key] || this.findCached(bookId, range, n)) { set = 2; while (bank.quizzes[`${key}::set${set}`]) set++; key = `${key}::set${set}`; }
    } else {
      const hit = this.findCached(bookId, range, n);
      if (hit) return { cached: true, key: hit.key, ...hit.record };
    }
    // Duplicate simultaneous request protection: share one in-flight generation per key.
    if (this.inflight.has(key)) { const r = await this.inflight.get(key); return { ...r, cached: true, joined: true }; }
    const p = this._generate(book, range, n, key, set);
    this.inflight.set(key, p);
    try { return await p; } finally { this.inflight.delete(key); }
  }

  async _generate(book, range, n, key, set = 1) {
    if (!this.ai.configured) throw new HttpError(503, 'OpenAI API key is not configured on the cloud backend.');
    const file = this.pdfInput(book);
    const title = String(book.title).replace(/"/g, "'");
    const pageRules = `- Use ONLY the attached PDF and ONLY the printed textbook pages ${range.start} to ${range.end} (inclusive).
- IMPORTANT: "printed page" is the number printed in the header/footer of the book page. It is NOT the PDF page position. The PDF starts with a cover, title and preface pages, so printed page ${range.start} is usually several PDF pages later than PDF page ${range.start}. First locate the pages whose printed number is between ${range.start} and ${range.end}; use content from those pages only.
- Never write a question from a page whose printed number is below ${range.start} or above ${range.end}. The source_note must give that printed page number (e.g. "Printed page ${range.start + 2}").
- Do not use outside facts. Do not invent textbook content.`;
    const format = `- Mix "mcq", "true_false" and "short_answer".
- MCQ: 4 options, "answer" must be the exact text of the correct option.
- true_false: options ["True","False"], answer "True" or "False".
- short_answer: options [], answer a short phrase (1-6 words) taken from the textbook.
- Every question: id, type, question, options, answer, explanation (1-2 sentences), chapter (lesson heading as printed), source_note (e.g. "Printed page ${range.start}"), important (true/false), why_important.
- Prefer questions on the key ideas of these pages. Set "important": true only for questions on what the textbook itself stresses: definitions, key terms, headings' main ideas, highlighted/boxed facts, tables, diagrams' labels, summaries and the end-of-lesson exercises (e.g. "Let us assess"). Usually about a third to a half of the questions. For those, "why_important" says why in under 12 words (e.g. "Definition given in a box on page ${range.start}"); otherwise "important": false and "why_important": "".`;
    const started = Date.now();
    // Never repeat questions already saved for these pages (earlier papers / sets).
    const existing = this.existingQuestions(book.id, range);
    const avoidOld = existing.length ? `\n- These questions were already used in earlier papers. Do NOT repeat them or ask the same fact again in other words; cover different facts from the pages:\n${existing.slice(-250).map(q => '- ' + q.slice(0, 110)).join('\n')}` : '';
    const ask = async (count, extra) => {
      this.onAiCall(); // daily cost cap (throws 429 when reached)
      const prompt = `You are creating a Kerala SCERT school practice paper from the attached textbook PDF.\nRules:\n${pageRules}\n- If the printed pages ${range.start}-${range.end} cannot be located or read, return exactly {"error":"page_range_not_found","message":"<short reason>"} and nothing else.\n- Create exactly ${count} questions in English.${extra || ''}${avoidOld}\n${format}\nReturn JSON only: {"book":"${title}","questions":[...]}`;
      const text = await this.ai.respond({ input: [{ role: 'user', content: [file, { type: 'input_text', text: prompt }] }], json: true, maxOutputTokens: Math.min(32000, 450 * count + 1500), timeoutMs: Math.max(this.generationTimeoutMs, 90000 + 3500 * count) }); // big papers need longer
      const data = parseModelJson(text);
      if (data && data.error) throw new HttpError(422, data.message ? `Pages ${range.text} could not be found in this textbook: ${String(data.message).slice(0, 200)}` : `Pages ${range.text} could not be found in this textbook.`, { code: 'page_range_not_found' });
      if (!data || !Array.isArray(data.questions)) throw new HttpError(502, 'The AI answer had no questions. Please retry.');
      return data.questions;
    };
    // Keep only questions that pass every check (answer key valid, printed page inside the range), no duplicates.
    const good = [], rejected = [], seen = new Set(); let repeats = 0;
    const take = list => list.forEach((q, i) => {
      try {
        const nq = normaliseQuestion(q, i, range); const k = Grader.normalize(nq.question);
        if (seen.has(k) || good.some(g => similarQuestion(g.question, nq.question))) return;
        if (existing.some(e => similarQuestion(e, nq.question))) { repeats++; return; }
        seen.add(k); good.push(nq);
      }
      catch (e) { rejected.push(e.message); }
    });
    // Round 1: ask for a few spare questions so one weak question doesn't waste the whole (paid) paper.
    // Extra questions cost very little (the PDF is the main cost), so ask generously.
    take(await ask(n + Math.max(5, Math.ceil(n * (n > 20 ? 0.4 : 0.6)))));
    // Round 2 (only if needed): ask just for the missing questions, strictly inside the range.
    if (good.length < n) {
      const missing = n - good.length;
      const avoid = good.map(q => '- ' + q.question.slice(0, 120)).join('\n');
      log.info(`quiz ${book.id} ${range.text}: round 1 gave ${good.length}/${n}; asking for ${missing} more`);
      take(await ask(Math.min(missing * 2 + 5, 60), `\n- These are ADDITIONAL questions. Some earlier questions used pages outside ${range.start}-${range.end} or repeated older questions; be strict about printed page numbers and choose new facts.${avoid ? `\n- Do not repeat these questions either:\n${avoid}` : ''}`));
    }
    if (good.length < n) {
      if (repeats && repeats >= rejected.length) throw new HttpError(502, `Only ${good.length} new questions could be made from printed pages ${range.text}; ${repeats} others repeated earlier papers. Nothing was saved. These pages may be used up – choose a wider range or fewer questions.`, { rejected });
      throw new HttpError(502, `Only ${good.length} of the ${n} questions came from printed pages ${range.text} (${rejected.slice(0, 2).join('; ')}). Nothing was saved. Check that these printed page numbers exist in this book, or choose a wider range.`, { rejected });
    }
    // Important questions first (keeping the AI's order inside each group).
    const chosen = good.slice(0, n);
    const questions = [...chosen.filter(q => q.important), ...chosen.filter(q => !q.important)].map((q, i) => ({ ...q, id: `q${i + 1}` }));
    if (repeats) log.info(`quiz ${book.id} ${range.text}: skipped ${repeats} repeated question(s)`);
    if (rejected.length) log.info(`quiz ${book.id} ${range.text}: dropped ${rejected.length} question(s): ${rejected.slice(0, 6).join(' | ')}`);
    const record = { book: book.title, bookId: book.id, chapter: `Pages ${range.text}${set > 1 ? ' · Set ' + set : ''}`, pages: set > 1 ? `${range.text} (Set ${set})` : range.text, ...(set > 1 ? { set } : {}), count: n, language: 'English', questions, createdAt: new Date().toISOString(), paperId: 'p_' + crypto.randomBytes(6).toString('hex') };
    const bank = this.readBank(); bank.quizzes[key] = record; writeJson(this.bankFile, bank);
    log.info(`quiz generated book=${book.id} pages=${range.text} n=${n} ms=${Date.now() - started}`);
    return { cached: false, key, ...record };
  }

  savedList() {
    const bank = this.readBank();
    return Object.entries(bank.quizzes).map(([key, q]) => ({ key, book: q.book, bookId: q.bookId, pages: q.pages, ...(q.set ? { set: q.set } : {}), count: q.count, createdAt: q.createdAt }))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }
  paper(key) {
    const r = this.readBank().quizzes[key];
    if (!r) throw new HttpError(404, 'Saved paper not found.');
    return { key, cached: true, ...r };
  }
  grade({ key, questions, answers, threshold }) {
    // Prefer the server's stored answer key; fall back to supplied questions (e.g. older clients).
    let qs = questions;
    if (key) qs = this.paper(key).questions;
    try { return Grader.grade(qs, answers, threshold); } catch (e) { throw new HttpError(400, e.message); }
  }

  addBook({ title, filename, bytes }) {
    if (bytes.subarray(0, 5).toString('ascii') !== '%PDF-') throw new HttpError(400, 'The uploaded file is not a PDF.');
    const hash = sha256(bytes);
    const idx = this.readIndex();
    const dup = idx.books.find(b => b.sha256 === hash);
    const id = 'book_' + crypto.randomBytes(8).toString('hex');
    const target = path.join(this.bookDir, `${id}.pdf`);
    fs.writeFileSync(target, bytes);
    const book = { id, title: String(title || filename || 'Textbook').slice(0, 160), filename: safeName(filename), storagePath: path.relative(this.dataDir, target), uploadedAt: new Date().toISOString(), status: 'uploaded', sha256: hash, bytes: bytes.length, ...(dup ? { duplicateOf: dup.id } : {}) };
    idx.books.push(book); writeJson(this.indexFile, idx);
    return publicBook(book);
  }
}
