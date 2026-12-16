// School Revision: textbook index, saved question bank, AI generation, grading.
// Behaviour follows the original server.mjs and the cloud build brief.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { readJson, writeJson, HttpError, sha256, log } from './util.mjs';

const require = createRequire(import.meta.url);
export const Grader = require('./grader.cjs');

export function safeName(n) {
  const b = path.basename(String(n || 'textbook.pdf')).replace(/[^\w.\-() ]/g, '_');
  return b.toLowerCase().endsWith('.pdf') ? b : b + '.pdf';
}
export function publicBook(b) {
  return { id: b.id, title: b.title || b.filename || 'Textbook', filename: b.filename || '', uploadedAt: b.uploadedAt || null, ...(b.duplicateOf ? { duplicateOf: b.duplicateOf } : {}) };
}
// Same key format as the original server so an existing saved-question-bank.json keeps working.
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
  return { id: q.id ? String(q.id) : `q${i + 1}`, type, question, options, answer: String(answer), explanation: String(q.explanation || '').trim(), chapter: String(q.chapter || '').trim(), source_note };
}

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
  listBooks() { return this.readIndex().books.filter(b => !b.hidden).map(publicBook); }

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

  async generate({ bookId, pages, count }) {
    if (!bookId) throw new HttpError(400, 'Select a subject/textbook.');
    const range = parseRange(pages, this.maxPageSpan);
    const n = Number(count);
    if (![10, 20].includes(n)) throw new HttpError(400, 'Question count must be 10 or 20.');
    const book = this.readIndex().books.find(b => b.id === bookId);
    if (!book) throw new HttpError(404, 'Subject not found in the existing textbook list.');
    const hit = this.findCached(bookId, range, n);
    if (hit) return { cached: true, key: hit.key, ...hit.record };
    const key = quizKey(bookId, range.text, n);
    // Duplicate simultaneous request protection: share one in-flight generation per key.
    if (this.inflight.has(key)) { const r = await this.inflight.get(key); return { ...r, cached: true, joined: true }; }
    const p = this._generate(book, range, n, key);
    this.inflight.set(key, p);
    try { return await p; } finally { this.inflight.delete(key); }
  }

  async _generate(book, range, n, key) {
    if (!this.ai.configured) throw new HttpError(503, 'OpenAI API key is not configured on the cloud backend.');
    const file = this.pdfInput(book);
    const title = String(book.title).replace(/"/g, "'");
    // Ask for a few spare questions so one weak question doesn't waste the whole (paid) paper.
    const ask = n + Math.max(3, Math.ceil(n * 0.3));
    const prompt = `You are creating a Kerala SCERT school practice paper from the attached textbook PDF.
Rules:
- Use ONLY the attached PDF and ONLY the printed textbook pages ${range.start} to ${range.end} (inclusive).
- "Printed page" means the page number printed on the book page itself, NOT the PDF viewer page index. Find the pages whose printed number is in that range.
- Do not use outside facts. Do not invent textbook content.
- If the printed pages ${range.start}-${range.end} cannot be located or read, return exactly {"error":"page_range_not_found","message":"<short reason>"} and nothing else.
- Otherwise create exactly ${ask} questions in English, a mix of "mcq", "true_false" and "short_answer".
- MCQ: 4 options, "answer" must be the exact text of the correct option.
- true_false: options ["True","False"], answer "True" or "False".
- short_answer: options [], answer a short phrase (1-6 words) taken from the textbook.
- Every question: id, type, question, options, answer, explanation (1-2 sentences), chapter (lesson heading as printed), source_note (e.g. "Printed page 14").
Return JSON only: {"book":"${title}","questions":[...]}`;
    this.onAiCall(); // daily cost cap (throws 429 when reached)
    const started = Date.now();
    const text = await this.ai.respond({ input: [{ role: 'user', content: [file, { type: 'input_text', text: prompt }] }], json: true, maxOutputTokens: n === 20 ? 11000 : 6500, timeoutMs: this.generationTimeoutMs });
    const data = parseModelJson(text);
    if (data && data.error) throw new HttpError(422, data.message ? `Pages ${range.text} could not be found in this textbook: ${String(data.message).slice(0, 200)}` : `Pages ${range.text} could not be found in this textbook.`, { code: 'page_range_not_found' });
    if (!data || !Array.isArray(data.questions)) throw new HttpError(502, 'The AI answer had no questions. Please retry.');
    // Keep only questions that pass every check (answer key valid, printed page inside the range).
    const good = [], rejected = [];
    data.questions.forEach((q, i) => { try { good.push(normaliseQuestion(q, i, range)); } catch (e) { rejected.push(e.message); } });
    if (good.length < n) throw new HttpError(502, `Only ${good.length} of the ${n} questions passed the quality check (${rejected.slice(0, 2).join('; ')}). Nothing was saved. Check that printed pages ${range.text} exist in this book, or try a slightly wider range.`, { rejected });
    const questions = good.slice(0, n).map((q, i) => ({ ...q, id: `q${i + 1}` }));
    if (rejected.length) log.info(`quiz ${book.id} ${range.text}: dropped ${rejected.length} question(s): ${rejected.join(' | ')}`);
    const record = { book: book.title, bookId: book.id, chapter: `Pages ${range.text}`, pages: range.text, count: n, language: 'English', questions, createdAt: new Date().toISOString(), paperId: 'p_' + crypto.randomBytes(6).toString('hex') };
    const bank = this.readBank(); bank.quizzes[key] = record; writeJson(this.bankFile, bank);
    log.info(`quiz generated book=${book.id} pages=${range.text} n=${n} ms=${Date.now() - started}`);
    return { cached: false, key, ...record };
  }

  savedList() {
    const bank = this.readBank();
    return Object.entries(bank.quizzes).map(([key, q]) => ({ key, book: q.book, bookId: q.bookId, pages: q.pages, count: q.count, createdAt: q.createdAt }))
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
