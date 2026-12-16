// End-to-end acceptance tests for the NUMA UK backend.
// A local fake OpenAI server replaces the real API so the tests can count every AI call
// and run without spending money. Run: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SECRET = 'sk-test-THISKEYMUSTNEVERLEAK1234567890';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'numa-test-'));
const DATA = path.join(TMP, 'data');
const OLD = path.join(TMP, 'old-backend');
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
const PDF2 = Buffer.from('%PDF-1.4\n% second book\n%%EOF\n');

// ---------- fake OpenAI ----------
const ai = { calls: { responses: 0, moderations: 0 }, delayMs: 0, lastAuth: null };
function fakeQuestions(n, start, citePage) {
  return Array.from({ length: n }, (_, i) => fakeQuestion(i, start, citePage)).map((q, i) => (i % 4 === 3 ? { ...q, important: true, why_important: 'Definition in a box' } : { ...q, important: false, why_important: '' }));
}
function fakeQuestion(i, start, citePage) {
  {
    const page = citePage ?? start + (i % 2);
    if (i % 3 === 0) return { id: `q${i + 1}`, type: 'mcq', question: `MCQ ${i + 1}?`, options: ['Alpha', 'Beta', 'Gamma', 'Delta'], answer: 'Beta', explanation: 'Because.', chapter: 'Lesson 1', source_note: `Printed page ${page}` };
    if (i % 3 === 1) return { id: `q${i + 1}`, type: 'true_false', question: `TF ${i + 1}?`, options: ['True', 'False'], answer: 'False', explanation: 'Because.', chapter: 'Lesson 1', source_note: `Printed page ${page}` };
    return { id: `q${i + 1}`, type: 'short_answer', question: `Short ${i + 1}?`, options: [], answer: 'chlorophyll pigment', explanation: 'Because.', chapter: 'Lesson 1', source_note: `Printed page ${page}` };
  }
}
const fake = http.createServer((req, res) => {
  let body = '';
  req.on('data', c => body += c);
  req.on('end', async () => {
    ai.lastAuth = req.headers.authorization;
    const j = JSON.parse(body || '{}');
    if (req.url.endsWith('/moderations')) { ai.calls.moderations++; res.end(JSON.stringify({ results: [{ flagged: /forbidden-topic/.test(j.input) }] })); return; }
    ai.calls.responses++;
    if (ai.delayMs) await new Promise(r => setTimeout(r, ai.delayMs));
    const text = JSON.stringify(j.input);
    const qm = text.match(/create exactly (\d+) questions/i); const pm = text.match(/printed textbook pages (\d+) to (\d+)/);
    let out;
    if (!qm) out = 'Hello! Let us learn photosynthesis step by step.';
    else {
      const n = Number(qm[1]), start = Number(pm[1]);
      if (start >= 900) out = JSON.stringify({ error: 'page_range_not_found', message: 'Printed pages not present in this PDF.' });
      else if (start === 77) out = JSON.stringify({ book: 'x', questions: fakeQuestions(n, start, 5) });
      else if (start === 88) out = JSON.stringify({ book: 'x', questions: fakeQuestions(2, start) });
      else if (start === 55) out = JSON.stringify({ book: 'x', questions: /ADDITIONAL/.test(text) ? fakeQuestions(n, start).map(q => ({ ...q, question: q.question + ' (extra)' })) : [...fakeQuestions(n - 4, start, 8), ...fakeQuestions(4, start)] });
      else if (start === 66) out = JSON.stringify({ book: 'x', questions: [...fakeQuestions(2, start, 9), ...fakeQuestions(n - 2, start)] });
      else if (/already used in earlier papers/.test(text)) {
        // A well-behaved model writes new questions; at page 120 it also repeats 3 old ones (must be filtered out).
        const fresh = fakeQuestions(n, start).map(q => ({ ...q, question: `${q.question} [call ${ai.calls.responses}]` }));
        out = JSON.stringify({ book: 'x', questions: start === 120 ? [...fakeQuestions(3, start), ...fresh] : fresh });
      }
      else out = JSON.stringify({ book: 'x', questions: fakeQuestions(n, start) });
    }
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ output: [{ type: 'message', content: [{ type: 'output_text', text: out }] }] }));
  });
});

// ---------- backend process ----------
let proc, base, logs = '';
const PORT = 39000 + Math.floor(Math.random() * 900);
function startServer() {
  return new Promise((resolve, reject) => {
    proc = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT), DATA_DIR: DATA, OPENAI_API_KEY: SECRET, OPENAI_BASE_URL: `http://127.0.0.1:${fake.address().port}/v1`, ADMIN_USERNAME: 'parent', ADMIN_PASSWORD: 'parent-pass-123', DAILY_AI_LIMIT: '50', QUIZ_GENERATE_PER_HOUR: '40' } });
    proc.stdout.on('data', d => { logs += d; if (String(d).includes('cloud backend')) resolve(); });
    proc.stderr.on('data', d => { logs += d; });
    proc.on('exit', c => { if (c) reject(new Error('server exited ' + c + logs)); });
    base = `http://127.0.0.1:${PORT}`;
  });
}
function stopServer() { return new Promise(r => { proc.once('exit', r); proc.kill('SIGTERM'); }); }
async function api(p, { method = 'GET', body, token, raw, type } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined || raw !== undefined) headers['Content-Type'] = type || 'application/json';
  const r = await fetch(base + p, { method, headers, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* html */ }
  return { status: r.status, json, text, headers: r.headers };
}
let parent, child;

before(async () => {
  await new Promise(r => fake.listen(0, '127.0.0.1', r));
  // Build web into backend/public and simulate the OLD backend data folder.
  execFileSync(process.execPath, ['scripts/build-web.mjs'], { cwd: ROOT });
  fs.mkdirSync(path.join(OLD, 'books'), { recursive: true });
  fs.mkdirSync(path.join(TMP, 'loose-pdfs'), { recursive: true });
  fs.writeFileSync(path.join(OLD, 'books', 'file-AAA111.pdf'), PDF);
  fs.writeFileSync(path.join(TMP, 'loose-pdfs', 'file-BBB222.pdf'), PDF2);
  fs.writeFileSync(path.join(OLD, 'books', 'file-CCC333.pdf'), PDF); // same bytes as AAA → duplicate
  fs.writeFileSync(path.join(OLD, 'book-index.json'), JSON.stringify({ books: [
    { id: 'file-AAA111', title: 'Basic Science Part 1', filename: 'science1.pdf', storagePath: 'data/books/file-AAA111.pdf', uploadedAt: '2026-06-01T00:00:00Z' },
    { id: 'file-BBB222', title: 'Social Science Part 1', filename: 'social1.pdf', storagePath: 'C:\\Users\\numa\\backend\\data\\books\\file-BBB222.pdf' },
    { id: 'file-CCC333', title: 'Basic Science Part 1 (copy)', filename: 'science1.pdf', storagePath: 'data/books/file-CCC333.pdf' },
    { id: 'file-DDD444', title: 'Maths Part 2', filename: 'maths2.pdf', storagePath: 'data/books/file-DDD444.pdf' }
  ] }));
  fs.writeFileSync(path.join(OLD, 'saved-question-bank.json'), JSON.stringify({ quizzes: { 'file-AAA111::30–31::10::English': { book: 'Basic Science Part 1', bookId: 'file-AAA111', pages: '30–31', count: 10, questions: fakeQuestions(10, 30), createdAt: '2026-06-02T00:00:00Z' } } }));
  await startServer();
  parent = (await api('/api/login', { method: 'POST', body: { username: 'parent', password: 'parent-pass-123' } })).json.token;
  await api('/api/admin/users', { method: 'POST', token: parent, body: { username: 'numa', password: 'child-pass-123', role: 'child' } });
  child = (await api('/api/login', { method: 'POST', body: { username: 'numa', password: 'child-pass-123' } })).json.token;
});
after(async () => { await stopServer(); fake.close(); fs.rmSync(TMP, { recursive: true, force: true }); });

test('migration: dry run writes nothing, apply keeps every book, finds duplicates and missing PDFs', async () => {
  const run = (...a) => { try { return { code: 0, out: execFileSync(process.execPath, ['scripts/migrate-books.mjs', ...a], { cwd: ROOT, encoding: 'utf8' }) }; } catch (e) { return { code: e.status, out: e.stdout }; } };
  const dry = run('--from', OLD, '--pdf-dir', path.join(TMP, 'loose-pdfs'), '--to', DATA);
  assert.equal(dry.code, 3); // one PDF missing
  assert.match(dry.out, /DRY RUN/);
  assert.equal(fs.existsSync(path.join(DATA, 'book-index.json')), false);
  const real = run('--from', OLD, '--pdf-dir', path.join(TMP, 'loose-pdfs'), '--to', DATA, '--apply');
  assert.match(real.out, /PDFs found: 3 · PDFs missing: 1 · duplicate PDFs: 1/);
  assert.match(real.out, /MISSING PDF: file-DDD444/);
  for (const id of ['file-AAA111', 'file-BBB222', 'file-CCC333']) assert.ok(fs.existsSync(path.join(DATA, 'books', `${id}.pdf`)), id);
  assert.ok(fs.existsSync(path.join(DATA, 'migration-report.json')));
  // Source files untouched
  assert.ok(fs.existsSync(path.join(OLD, 'books', 'file-CCC333.pdf')));
});

test('AT1 app opens: existing UI is served', async () => {
  const r = await api('/');
  assert.equal(r.status, 200);
  assert.match(r.text, /NUMA UK/); assert.match(r.text, /School Revision/); assert.match(r.text, /My Diary|diary/);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
});

test('AT2 /api/health OK and reveals no secret', async () => {
  const r = await api('/api/health');
  assert.equal(r.status, 200); assert.equal(r.json.ok, true); assert.equal(r.json.aiConfigured, true);
  assert.ok(!r.text.includes(SECRET));
});

test('security: sign-in required, wrong password rejected, child cannot upload', async () => {
  assert.equal((await api('/api/books')).status, 401);
  assert.equal((await api('/api/login', { method: 'POST', body: { username: 'parent', password: 'wrong-password' } })).status, 401);
  const up = await api('/api/books/upload?title=X', { method: 'POST', token: child, raw: PDF, type: 'application/pdf' });
  assert.equal(up.status, 403);
});

test('AT3 /api/books returns all migrated textbooks', async () => {
  const r = await api('/api/books', { token: child });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.books.map(b => b.id).sort(), ['file-AAA111', 'file-BBB222', 'file-CCC333', 'file-DDD444']);
  assert.equal(r.json.books.find(b => b.id === 'file-CCC333').duplicateOf, 'file-AAA111');
  const v = await api('/api/admin/books/verify', { token: parent });
  assert.equal(v.json.total, 4); assert.equal(v.json.missing, 1);
});

let paper10;
test('AT4 page 10-20 + 10 questions → exactly 10 (new generation)', async () => {
  const before = ai.calls.responses;
  const r = await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', pages: '10-20', count: 10 } });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.json.cached, false); assert.equal(r.json.questions.length, 10);
  assert.equal(ai.calls.responses, before + 1);
  assert.equal(ai.lastAuth, `Bearer ${SECRET}`); // key only sent server → OpenAI
  for (const q of r.json.questions) { assert.ok(q.answer && q.explanation && q.chapter && q.source_note); }
  assert.deepEqual([...new Set(r.json.questions.map(q => q.type))].sort(), ['mcq', 'short_answer', 'true_false']);
  paper10 = r.json;
});

test('important questions are marked and come first', async () => {
  const r = await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', pages: '400-410', count: 20 } });
  assert.equal(r.status, 200, r.text);
  const flags = r.json.questions.map(q => !!q.important);
  assert.ok(flags.filter(Boolean).length >= 3, 'some questions are important');
  assert.equal(flags.indexOf(false), flags.filter(Boolean).length, 'all important questions come before the others');
  const imp = r.json.questions.find(q => q.important);
  assert.equal(imp.why_important, 'Definition in a box');
  assert.ok(r.json.questions.filter(q => !q.important).every(q => !('important' in q) && !('why_important' in q)));
  assert.deepEqual(r.json.questions.map(q => q.id), r.json.questions.map((_, i) => `q${i + 1}`));
  // Grading still matches the reordered answer key.
  const g = await api('/api/quiz/grade', { method: 'POST', token: child, body: { key: r.json.key, answers: r.json.questions.map(q => q.answer) } });
  assert.equal(g.json.score, 20);
});

test('AT5 same request again → cached:true, no OpenAI call', async () => {
  const before = ai.calls.responses;
  const r = await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', pages: '10 - 20', count: 10 } });
  assert.equal(r.json.cached, true); assert.equal(r.json.questions.length, 10);
  assert.equal(ai.calls.responses, before);
  assert.deepEqual(r.json.questions, paper10.questions);
});

test('AT6 same pages + 20 questions → exactly 20, separate cache key', async () => {
  const r = await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', pages: '10-20', count: 20 } });
  assert.equal(r.json.cached, false); assert.equal(r.json.questions.length, 20);
  assert.notEqual(r.json.key, paper10.key);
  const again10 = await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', pages: '10-20', count: 10 } });
  assert.equal(again10.json.questions.length, 10);
});

test('legacy saved paper from the old server (en dash key) is reused with no API call', async () => {
  const before = ai.calls.responses;
  const r = await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', pages: '30–31', count: 10 } });
  assert.equal(r.status, 200, r.text); assert.equal(r.json.cached, true); assert.equal(ai.calls.responses, before);
});

test('30 and 50 question papers; "New set" makes a different paper for the same pages, never repeating questions', async () => {
  const gen = body => api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', ...body } });
  const r50 = await gen({ pages: '200-229', count: 50 });
  assert.equal(r50.status, 200, r50.text); assert.equal(r50.json.questions.length, 50);
  const r30 = await gen({ pages: '300-329', count: 30 });
  assert.equal(r30.json.questions.length, 30);
  assert.equal((await gen({ pages: '300-329', count: 40 })).status, 400);

  const base = await gen({ pages: '120-130', count: 10 });
  assert.equal(base.status, 200); assert.equal(base.json.cached, false);
  let before = ai.calls.responses;
  const s2 = await gen({ pages: '120-130', count: 10, newSet: true });
  assert.equal(s2.status, 200, s2.text);
  assert.equal(s2.json.cached, false); assert.equal(s2.json.set, 2);
  assert.match(s2.json.key, /::set2$/); assert.equal(s2.json.pages, '120-130 (Set 2)');
  assert.equal(s2.json.questions.length, 10);
  assert.equal(ai.calls.responses - before, 1, 'one AI call; repeated questions filtered without a second call');
  const old = new Set(base.json.questions.map(q => q.question));
  assert.ok(s2.json.questions.every(q => !old.has(q.question)), 'no question repeated from set 1');
  // Normal "Generate" for the same pages still opens set 1 free; New set again makes set 3.
  before = ai.calls.responses;
  const again = await gen({ pages: '120-130', count: 10 });
  assert.equal(again.json.cached, true); assert.equal(again.json.key, base.json.key); assert.equal(ai.calls.responses, before);
  const s3 = await gen({ pages: '120-130', count: 10, newSet: true });
  assert.equal(s3.json.set, 3);
  const used = new Set([...old, ...s2.json.questions.map(q => q.question)]);
  assert.ok(s3.json.questions.every(q => !used.has(q.question)));
  // An overlapping range (125-140) also avoids questions already saved for those pages.
  const ov = await gen({ pages: '125-140', count: 10 });
  assert.ok(ov.json.questions.every(q => !used.has(q.question)));
  const saved = await api('/api/quiz/saved', { token: child });
  assert.ok(saved.json.quizzes.some(q => q.set === 3));
});

test('similar-question check', async () => {
  const { similarQuestion } = await import('../lib/quiz.mjs');
  assert.ok(similarQuestion('What is photosynthesis?', 'what is  Photosynthesis'));
  assert.ok(similarQuestion('Which pigment in green leaves absorbs sunlight for photosynthesis?', 'Which pigment absorbs sunlight in green leaves during photosynthesis?'));
  assert.ok(!similarQuestion('Which pigment in green leaves absorbs sunlight for photosynthesis?', 'Which gas do plants release into the air during photosynthesis in daylight?'));
  assert.ok(!similarQuestion('MCQ 1?', 'MCQ 1? [call 5]'));
  assert.ok(!similarQuestion('What is the value of 15 multiplied by 12 in this sum?', 'What is the value of 16 multiplied by 12 in this sum?'), 'different numbers = different question');
});

test('AT7 grading is local: no OpenAI call, uses stored answer key', async () => {
  const before = { ...ai.calls };
  const answers = paper10.questions.map(q => q.type === 'mcq' ? 'B' : q.type === 'true_false' ? 'false' : 'Chlorophyll pigment.');
  const r = await api('/api/quiz/grade', { method: 'POST', token: child, body: { key: paper10.key, answers } });
  assert.equal(r.status, 200); assert.equal(r.json.score, 10); assert.equal(r.json.passed, true);
  const wrong = await api('/api/quiz/grade', { method: 'POST', token: child, body: { key: paper10.key, answers: answers.map(() => 'xyz') } });
  assert.equal(wrong.json.score, 0); assert.equal(wrong.json.passed, false);
  assert.deepEqual(ai.calls, before);
});

test('duplicate simultaneous requests share ONE AI call', async () => {
  ai.delayMs = 400; const before = ai.calls.responses;
  const body = { bookId: 'file-BBB222', pages: '40-45', count: 10 };
  const rs = await Promise.all([1, 2, 3].map(() => api('/api/quiz/generate', { method: 'POST', token: child, body })));
  ai.delayMs = 0;
  assert.ok(rs.every(r => r.status === 200 && r.json.questions.length === 10));
  assert.equal(ai.calls.responses, before + 1);
});

test('AT9 bad / unfindable page ranges → clear error, nothing invented or cached', async () => {
  for (const pages of ['abc', '20-10', '1-200']) assert.equal((await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', pages, count: 10 } })).status, 400, pages);
  assert.equal((await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', pages: '10-20', count: 15 } })).status, 400);
  const nf = await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', pages: '950-960', count: 10 } });
  assert.equal(nf.status, 422); assert.match(nf.json.error, /could not be found/);
  const out = await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', pages: '77-80', count: 10 } });
  assert.equal(out.status, 502); assert.match(out.json.error, /outside 77-80/);
  const short = await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', pages: '88-90', count: 10 } });
  assert.equal(short.status, 502); assert.match(short.json.error, /Only \d+ of the 10/);
  const mixed = await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', pages: '66-70', count: 10 } });
  assert.equal(mixed.status, 200, mixed.text); assert.equal(mixed.json.questions.length, 10);
  assert.ok(mixed.json.questions.every(q => !/ 9$/.test(q.source_note)), 'out-of-range questions dropped');
  const c0 = ai.calls.responses;
  const topup = await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-AAA111', pages: '55-60', count: 20 } });
  assert.equal(topup.status, 200, topup.text); assert.equal(topup.json.questions.length, 20);
  assert.equal(ai.calls.responses, c0 + 2, 'one extra top-up call only');
  assert.equal(new Set(topup.json.questions.map(q => q.question)).size, 20, 'no duplicates');
  const missing = await api('/api/quiz/generate', { method: 'POST', token: child, body: { bookId: 'file-DDD444', pages: '1-5', count: 10 } });
  assert.equal(missing.status, 409); assert.match(missing.json.error, /not in cloud storage/);
  const saved = (await api('/api/quiz/saved', { token: child })).json.quizzes.map(q => q.pages);
  assert.ok(!saved.includes('950-960') && !saved.includes('77-80') && !saved.includes('88-90') && saved.includes('66-70'));
});

test('parent upload stores PDF on the persistent volume, rejects non-PDF', async () => {
  const bad = await api('/api/books/upload?title=Bad', { method: 'POST', token: parent, raw: Buffer.from('hello'), type: 'application/pdf' });
  assert.equal(bad.status, 400);
  const ok = await api('/api/books/upload?title=English%20Reader&filename=english.pdf', { method: 'POST', token: parent, raw: Buffer.from('%PDF-1.7\nnew\n%%EOF'), type: 'application/pdf' });
  assert.equal(ok.status, 200); assert.ok(fs.existsSync(path.join(DATA, 'books', `${ok.json.book.id}.pdf`)));
  // Page count is shown in the book list (plain and compressed object-stream PDFs).
  const plain = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type /Pages /Kids [] /Count 120>>endobj\n%%EOF\n');
  const inner = zlib.deflateSync(Buffer.from('<</Type/Pages/Count 88/Kids[]>>'));
  const packed = Buffer.concat([Buffer.from(`%PDF-1.5\n5 0 obj<</Type/ObjStm/N 1/First 4/Filter/FlateDecode/Length ${inner.length}>>stream\n`), inner, Buffer.from('\nendstream endobj\n%%EOF\n')]);
  const a1 = await api('/api/books/upload?title=Plain&filename=plain.pdf', { method: 'POST', token: parent, raw: plain, type: 'application/pdf' });
  const a2 = await api('/api/books/upload?title=Packed&filename=packed.pdf', { method: 'POST', token: parent, raw: packed, type: 'application/pdf' });
  const list = (await api('/api/books', { token: child })).json;
  const books = Array.isArray(list) ? list : list.books;
  assert.equal(books.find(b => b.id === a1.json.book.id).pageCount, 120);
  assert.equal(books.find(b => b.id === a2.json.book.id).pageCount, 88);
  assert.equal(JSON.parse(fs.readFileSync(path.join(DATA, 'book-index.json'), 'utf8')).books.find(b => b.id === a1.json.book.id).pageCount, 120, 'remembered in the index');
});

test('NUMA AI chat works through the server, moderation blocks unsafe input', async () => {
  const r = await api('/api/ai', { method: 'POST', token: child, body: { message: 'Teach me photosynthesis', mode: 'tutor', history: [] } });
  assert.equal(r.status, 200); assert.match(r.json.answer, /photosynthesis/);
  const m = await api('/api/ai', { method: 'POST', token: child, body: { message: 'forbidden-topic please', mode: 'tutor' } });
  assert.equal(m.json.moderated, true); assert.match(m.json.answer, /1098/);
});

test('cloud backup: save, conflict detection, snapshots, restore', async () => {
  const world = { diary: [{ date: '2026-12-15', moment: 'First entry' }], stars: 5 };
  const a = await api('/api/sync', { method: 'PUT', token: child, body: { baseVersion: 0, payload: { world, school: {} }, deviceId: 'phone' } });
  assert.equal(a.json.version, 1);
  const stale = await api('/api/sync', { method: 'PUT', token: child, body: { baseVersion: 0, payload: { world, school: {} }, deviceId: 'tablet' } });
  assert.equal(stale.status, 409); assert.equal(stale.json.conflict, true);
  await api('/api/sync', { method: 'PUT', token: child, body: { baseVersion: 1, payload: { world: { ...world, stars: 9 }, school: {} } } });
  const g = await api('/api/sync', { token: child });
  assert.equal(g.json.version, 2); assert.equal(g.json.payload.world.stars, 9);
  const snaps = await api('/api/sync/snapshots', { token: child });
  assert.equal(snaps.json.snapshots.length, 2);
  const v1 = await api('/api/sync/snapshots/1', { token: child });
  assert.equal(v1.json.payload.world.stars, 5);
  // Another user cannot see this backup
  assert.equal((await api('/api/sync', { token: parent })).json.version, 0);
});

test('AT8 restart/redeploy: books, saved papers, accounts and backups persist', async () => {
  await stopServer(); await startServer();
  const tok = (await api('/api/login', { method: 'POST', body: { username: 'numa', password: 'child-pass-123' } })).json.token;
  assert.equal((await api('/api/books', { token: tok })).json.books.length, 7); // 4 migrated + 3 uploaded
  const before = ai.calls.responses;
  const r = await api('/api/quiz/generate', { method: 'POST', token: tok, body: { bookId: 'file-AAA111', pages: '10-20', count: 20 } });
  assert.equal(r.json.cached, true); assert.equal(ai.calls.responses, before);
  assert.equal((await api('/api/sync', { token: tok })).json.version, 2);
});

test('AT10 API key never appears in app files, responses or logs', async () => {
  const pub = path.join(ROOT, 'public');
  const all = fs.readdirSync(pub, { recursive: true }).map(f => path.join(pub, f)).filter(f => fs.statSync(f).isFile());
  for (const f of all) assert.ok(!fs.readFileSync(f, 'utf8').includes(SECRET), f);
  assert.ok(!logs.includes(SECRET), 'secret found in server logs');
  assert.ok(!fs.readdirSync(DATA, { recursive: true }).some(f => { const p = path.join(DATA, f); return fs.statSync(p).isFile() && fs.readFileSync(p, 'utf8').includes(SECRET); }), 'secret stored in DATA_DIR');
});

test('shared grader: backend and app copies are identical; grading rules', async () => {
  assert.equal(fs.readFileSync(path.join(ROOT, 'lib/grader.cjs'), 'utf8'), fs.readFileSync(path.join(ROOT, '../frontend/www/grader.js'), 'utf8'));
  const { createRequire } = await import('node:module');
  const G = createRequire(import.meta.url)('../lib/grader.cjs');
  const qs = [
    { type: 'mcq', options: ['Root', 'Leaf', 'Stem', 'Seed'], answer: 'Leaf' },
    { type: 'true_false', answer: 'True' },
    { type: 'short_answer', answer: 'Mitochondria' },
    { type: 'short_answer', answer: 'the process of photosynthesis' }
  ];
  const r = G.grade(qs, ['b', 'ശരി', 'mitochondria!', 'Photosynthesis process'], 80);
  assert.equal(r.score, 4);
  assert.equal(G.grade(qs, ['A', 'False', 'nucleus', 'process'], 80).score, 0);
});
