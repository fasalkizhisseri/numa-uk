// Browser test of the real app UI on a phone-sized screen (Playwright + Chromium).
// Uses a fake OpenAI server, so it is free. Run: node test/ui.e2e.mjs [screenshotDir]
// Needs Playwright (npm i -D playwright && npx playwright install chromium) – not needed in production.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright')); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.resolve(process.argv[2] || path.join(os.tmpdir(), 'numa-shots'));
fs.mkdirSync(SHOTS, { recursive: true });
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'numa-ui-'));
const results = [];
const check = (name, cond, info = '') => { results.push({ name, ok: !!cond, info }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' – ' + info : '')); };

// fake OpenAI
let aiCalls = 0;
const fake = http.createServer((req, res) => { let b = ''; req.on('data', c => b += c); req.on('end', () => {
  if (req.url.endsWith('/moderations')) return res.end(JSON.stringify({ results: [{ flagged: false }] }));
  aiCalls++; const t = JSON.stringify(JSON.parse(b).input); const qm = t.match(/create exactly (\d+) questions/i); const pm = t.match(/pages (\d+) to (\d+)/);
  let out = 'Photosynthesis is how plants make food using sunlight. / പ്രകാശസംശ്ലേഷണം.';
  if (qm) { const n = +qm[1], p = +pm[1]; out = JSON.stringify({ questions: Array.from({ length: n }, (_, i) => i % 3 === 0 ? { important: true, why_important: 'Main idea of the lesson', id: 'q' + (i + 1), type: 'mcq', question: `Which part of the plant makes food? (${i + 1})`, options: ['Root', 'Leaf', 'Stem', 'Flower'], answer: 'Leaf', explanation: 'Leaves contain chlorophyll.', chapter: 'Life processes', source_note: `Printed page ${p}` } : i % 3 === 1 ? { id: 'q' + (i + 1), type: 'true_false', question: `Roots make food for the plant. (${i + 1})`, options: ['True', 'False'], answer: 'False', explanation: 'Leaves make food.', chapter: 'Life processes', source_note: `Printed page ${p + 1}` } : { id: 'q' + (i + 1), type: 'short_answer', question: `Name the green pigment in leaves. (${i + 1})`, options: [], answer: 'Chlorophyll', explanation: 'Chlorophyll absorbs light.', chapter: 'Life processes', source_note: `Printed page ${p}` }) }); }
  res.end(JSON.stringify({ output: [{ content: [{ type: 'output_text', text: out }] }] }));
}); });
await new Promise(r => fake.listen(0, '127.0.0.1', r));

execFileSync(process.execPath, ['scripts/build-web.mjs'], { cwd: ROOT });
fs.mkdirSync(path.join(DATA, 'books'), { recursive: true });
fs.writeFileSync(path.join(DATA, 'books', 'file-SCI8.pdf'), '%PDF-1.4\n%%EOF');
fs.writeFileSync(path.join(DATA, 'book-index.json'), JSON.stringify({ books: [{ id: 'file-SCI8', title: 'Basic Science – Standard VIII Part 1', filename: 'sci8.pdf', storagePath: 'books/file-SCI8.pdf' }] }));
const PORT = 41000 + Math.floor(Math.random() * 900);
const srv = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT), DATA_DIR: DATA, OPENAI_API_KEY: 'sk-test-ui-0123456789abcdefghij', OPENAI_BASE_URL: `http://127.0.0.1:${fake.address().port}/v1`, ADMIN_USERNAME: 'parent', ADMIN_PASSWORD: 'parent-pass-123' } });
await new Promise(r => srv.stdout.on('data', d => String(d).includes('backend') && r()));
const BASE = `http://127.0.0.1:${PORT}`;
// parent creates the child account through the API
const pt = (await (await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'parent', password: 'parent-pass-123' }) })).json()).token;
await fetch(BASE + '/api/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + pt }, body: JSON.stringify({ username: 'numa', password: 'numa-pass-123', role: 'child' }) });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
page.on('dialog', d => d.accept());
const shot = n => page.screenshot({ path: path.join(SHOTS, n + '.png') });
const clickText = async (t) => page.getByText(t, { exact: false }).first().click();

try {
  await page.goto(BASE + '/');
  await page.waitForSelector('#view .card');
  check('Home screen renders (existing UI kept)', await page.locator('text=Small steps. Strong future.').count() > 0);
  await shot('01-home');

  // Diary (offline feature)
  await page.click('#tabs button[data-page="diary"]');
  await page.fill('#d1', 'Today I learned how leaves make food.');
  await clickText('Save diary entry');
  check('Diary entry saved on device', await page.evaluate(() => JSON.parse(localStorage.numa_world_v1).diary.length) === 1);

  // Malayalam
  await page.click('#langBtn');
  check('Malayalam language switch', (await page.textContent('#tabs')).includes('ഡയറി'));
  await shot('02-diary-malayalam');
  await page.click('#langBtn');

  // School Revision without sign-in
  await page.click('#tabs button[data-page="school"]');
  check('School Revision asks to sign in when signed out', (await page.textContent('#schoolBooksList')).includes('Sign in'));

  // Sign in via Cloud account
  await page.evaluate(() => NumaApp.go('cloud'));
  await page.fill('#cloudUser', 'numa'); await page.fill('#cloudPass', 'numa-pass-123');
  await clickText('Sign in securely');
  await page.waitForSelector('text=Backup & sync');
  check('Secure sign-in works', await page.evaluate(() => NumaCloud.signedIn()));
  await page.waitForFunction(() => NumaCloud.meta().version >= 1, null, { timeout: 8000 });
  check('First cloud backup created after sign-in', await page.evaluate(() => NumaCloud.meta().version) >= 1);
  await shot('03-cloud-account');

  // Generate quiz
  await page.click('#tabs button[data-page="school"]');
  await page.waitForFunction(() => document.querySelectorAll('#schoolBookSelect option').length > 1);
  await page.selectOption('#schoolBookSelect', 'file-SCI8');
  await page.fill('#schoolPages', '10-20');
  await clickText('Generate quiz');
  await page.waitForSelector('text=QUESTION 10 / 10').catch(async e => { console.log('STATUS:', await page.locator('#schoolQuizStatus').textContent(), 'ERR:', errors); throw e; });
  check('10 questions generated', await page.locator('#schoolQuizArea .card').count() === 10);
  check('Status shows "Newly generated"', (await page.textContent('#schoolQuizStatus')).includes('Newly generated'));
  await shot('04-school-quiz');
  await page.waitForTimeout(100);
  check('Book info shows saved papers for the selected book', /1\s*saved paper · 10 questions/.test(await page.textContent('#schoolBookInfo')), await page.textContent('#schoolBookInfo'));
  // answer everything correctly
  const qs = await page.evaluate(() => NumaApp.schoolData().papers[Object.keys(NumaApp.schoolData().papers)[0]].questions);
  for (let i = 0; i < qs.length; i++) {
    const q = qs[i];
    if (q.type === 'short_answer') await page.locator('#schoolQuizArea .card').nth(i).locator('input.sq-input').fill('chlorophyll');
    else await page.locator(`input[name="schoolq${i}"][data-v="${q.answer}"]`).check();
  }
  const callsBeforeGrade = aiCalls;
  await clickText('Submit answers & check score');
  await page.waitForSelector('text=Quiz result');
  check('Grading: 10/10 shown', (await page.textContent('#schoolQuizArea')).includes('10 / 10'));
  check('Grading made no AI call', aiCalls === callsBeforeGrade);
  check('Graded on the server', (await page.textContent('#schoolQuizArea')).includes('NUMA server'));
  await shot('05-school-result');
  // Important questions
  check('Important questions marked ⭐', (await page.locator('#schoolQuizArea .result-row', { hasText: '⭐' }).count()) === 4);
  await clickText('Practise important only');
  await page.waitForSelector('text=QUESTION 4 / 4').catch(async e => { console.log('ERR:', errors, (await page.textContent('#schoolQuizArea')).slice(0, 300)); throw e; });
  check('Practise important only shows the 4 important questions first', (await page.locator('#schoolQuizArea .card .tag', { hasText: 'IMPORTANT' }).count()) === 4);
  await shot('05b-important-only');
  for (let i = 0; i < 4; i++) await page.locator(`input[name="schoolq${i}"][data-v="Leaf"]`).check();
  await clickText('Submit answers & check score');
  await page.waitForSelector('text=Quiz result');
  check('Important-only paper graded on this phone: 4/4', (await page.textContent('#schoolQuizArea')).includes('4 / 4') && (await page.textContent('#schoolQuizArea')).includes('this phone'));

  // Same request → saved paper, no AI call
  await clickText('New pages');
  await page.fill('#schoolPages', '10-20');
  const callsBefore = aiCalls;
  await clickText('Generate quiz');
  await page.waitForSelector('text=QUESTION 1 / 10');
  check('Same request reuses saved paper (no AI call)', aiCalls === callsBefore && (await page.textContent('#schoolQuizStatus')).includes('Saved paper'));

  // 20 questions → separate paper
  await page.selectOption('#schoolQuizCount', '20');
  await clickText('Generate quiz');
  await page.waitForSelector('text=QUESTION 20 / 20');
  check('20-question paper generated separately', await page.locator('#schoolQuizArea .card').count() === 20 && aiCalls === callsBefore + 1);

  // Offline: open saved paper and grade on device
  await ctx.setOffline(true);
  await page.click('#tabs button[data-page="home"]'); await page.click('#tabs button[data-page="school"]');
  await page.waitForTimeout(500);
  check('Offline badge visible', await page.locator('#netBadge').isVisible());
  await page.locator('#schoolSavedList button', { hasText: 'Open' }).last().click();
  await page.waitForSelector('text=QUESTION 1 / 10');
  for (let i = 0; i < 10; i++) {
    const q = qs[i];
    if (q.type === 'short_answer') await page.locator('#schoolQuizArea .card').nth(i).locator('input.sq-input').fill('leaf');
    else await page.locator(`input[name="schoolq${i}"]`).first().check();
  }
  await clickText('Submit answers & check score');
  await page.waitForSelector('text=Quiz result');
  check('Offline grading on the phone', (await page.textContent('#schoolQuizArea')).includes('this phone'));
  await shot('06-offline-grading');

  // Games World offline
  await page.evaluate(() => NumaApp.go('games'));
  check('Games World hub (offline)', await page.locator('text=Brain Training').count() > 0);
  await shot('07-games');
  await page.evaluate(() => NumaGames.open('maths'));
  await clickText('Start');
  for (let k = 0; k < 4; k++) { const a = await page.evaluate(() => NumaGames._ans()); await page.fill('#mathAns', String(a)); await page.evaluate(() => NumaGames.mathsCheck()); }
  check('Maths Sprint counts correct answers', (await page.textContent('#mathScore')) === '4');
  await page.evaluate(() => NumaGames.open('scramble'));
  check('Word Scramble opens', await page.locator('#scrAns').count() === 1);
  await page.evaluate(() => NumaGames.open('breathe'));
  await clickText('1 min');
  await page.waitForTimeout(300);
  check('Breathing exercise runs', (await page.textContent('#breathText')).length > 0);
  await page.evaluate(() => NumaGames.open('draw'));
  await page.waitForFunction(() => document.getElementById('drawCanvas')?._ready === true);
  const box = await page.locator('#drawCanvas').boundingBox();
  await page.mouse.move(box.x + 30, box.y + 30); await page.mouse.down(); await page.mouse.move(box.x + 200, box.y + 160, { steps: 8 }); await page.mouse.up();
  await shot('08-drawing');
  check('Drawing pad draws', await page.evaluate(() => { const c = document.getElementById('drawCanvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) if (d[i] > 150) return true; return false; }));

  // Rewards
  await page.evaluate(() => NumaApp.go('rewards'));
  check('Rewards page with badges', await page.locator('.badge.on').count() >= 2, (await page.locator('.badge.on').count()) + ' badges earned');
  await shot('09-rewards');

  // Android back-button behaviour
  check('Back button: sub-page → My World', await page.evaluate(() => window.numaBack() && NumaApp.subpage() === ''));

  // Back online → auto/forced backup
  await ctx.setOffline(false);
  await page.evaluate(() => NumaApp.go('cloud'));
  await clickText('Back up now');
  await page.waitForFunction(() => /Backed up/.test(document.getElementById('cloudMsg').textContent), null, { timeout: 8000 });
  const sync = await (await fetch(BASE + '/api/sync', { headers: { Authorization: 'Bearer ' + await page.evaluate(() => localStorage.numa_cloud_token) } })).json();
  check('Cloud backup contains diary and saved papers', sync.payload.world.diary.length === 1 && Object.keys(sync.payload.school.papers).length === 2);

  // Restore on a "new phone"
  const ctx2 = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true });
  const p2 = await ctx2.newPage(); p2.on('dialog', d => d.accept());
  await p2.goto(BASE + '/'); await p2.evaluate(() => NumaApp.go('cloud'));
  await p2.fill('#cloudUser', 'numa'); await p2.fill('#cloudPass', 'numa-pass-123'); await p2.getByText('Sign in securely').click();
  await p2.waitForFunction(() => NumaApp.data.diary.length === 1, null, { timeout: 8000 });
  check('New phone: sign-in restores diary + saved papers', await p2.evaluate(() => Object.keys(NumaApp.schoolData().papers).length) === 2);
  await ctx2.close();

  // Papers file: export on one device, add on another (free / no-server path)
  const papersJson = await page.evaluate(() => JSON.stringify({ type: 'numa-papers', version: 1, papers: NumaApp.schoolData().papers }));
  const ctx3 = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true });
  const p3 = await ctx3.newPage();
  await p3.goto(BASE + '/'); await p3.click('#tabs button[data-page="school"]');
  await p3.setInputFiles('input[type=file][accept*=json]', { name: 'numa-papers.json', mimeType: 'application/json', buffer: Buffer.from(papersJson) });
  await p3.waitForFunction(() => /papers added/.test(document.getElementById('schoolSavedStatus').textContent));
  check('Add papers from a file (no sign-in, no server call)', await p3.evaluate(() => Object.keys(NumaApp.schoolData().papers).length) === 2);
  await ctx3.close();

  // My World buttons (were dead before v2.3), lessons and offline practice papers
  await page.evaluate(() => setPage('more'));
  await page.locator('#view .module', { hasText: 'Goals' }).first().click();
  check('My World → Goals & Dreams opens', await page.evaluate(() => NumaApp.subpage()) === 'goals');
  for (const sp of ['progress', 'settings', 'routineEdit', 'habits', 'familyGate', 'reportGate']) {
    await page.evaluate(() => setPage('more'));
    await page.evaluate(s => document.querySelector(`#view [onclick*="subpage='${s}'"]`).click(), sp);
    if (await page.evaluate(() => NumaApp.subpage()) !== sp) check('My World → ' + sp + ' opens', false);
  }
  check('My World → Progress, Settings, Routine, Habits, Family, Reports open', true);
  const lessonCounts = await page.evaluate(() => Object.fromEntries(Object.entries(NUMA_LESSONS).map(([k, v]) => [k, v.length])));
  check('Learning Worlds have 8+ lessons each (12 worlds)', Object.keys(lessonCounts).length >= 11 && Object.values(lessonCounts).every(n => n >= 8), JSON.stringify(lessonCounts));
  await page.evaluate(() => { setPage('learn'); openModule('stories'); });
  const t1 = await page.textContent('#lessonText');
  await page.getByText('Next', { exact: false }).first().click();
  check('Lesson Next button changes the lesson', (await page.textContent('#lessonText')) !== t1);
  await page.click('#tabs button[data-page="school"]');
  await page.selectOption('#practiceSubject', 'maths'); await page.selectOption('#practiceCount', '20');
  const before20 = aiCalls;
  await page.getByText('Create practice paper', { exact: false }).click();
  await page.waitForSelector('text=QUESTION 20 / 20');
  const mq = await page.evaluate(() => { const p = Object.values(NumaApp.schoolData().papers).find(x => x.bookId === 'practice-maths'); return p.questions; });
  for (let i = 0; i < mq.length; i++) {
    const q = mq[i];
    if (q.type === 'short_answer') await page.locator('#schoolQuizArea .card').nth(i).locator('input.sq-input').fill(q.answer);
    else await page.locator(`input[name="schoolq${i}"][data-v="${q.answer}"]`).check();
  }
  await page.getByText('Submit answers & check score').click();
  await page.waitForSelector('text=Quiz result');
  check('Offline maths practice paper: 20/20 with correct answers, no AI call', (await page.textContent('#schoolQuizArea')).includes('20 / 20') && aiCalls === before20);

  // NUMA AI mentor
  await page.evaluate(() => NumaApp.go('ai'));
  await page.fill('#aiInput', 'What is photosynthesis?');
  await page.click('#aiSendBtn');
  await page.waitForSelector('.ai-msg:has-text("Photosynthesis is how")');
  check('NUMA AI chat answers through the server', true);
  await shot('10-ai');

  check('No JavaScript errors', errors.length === 0, errors.join(' | '));
} catch (e) {
  check('UI test crashed', false, e.message); await shot('zz-error');
} finally {
  await browser.close(); srv.kill(); fake.close(); fs.rmSync(DATA, { recursive: true, force: true });
  const failed = results.filter(r => !r.ok).length;
  fs.writeFileSync(path.join(SHOTS, 'ui-results.json'), JSON.stringify(results, null, 2));
  console.log(`\n${results.length - failed}/${results.length} UI checks passed. Screenshots: ${SHOTS}`);
  process.exit(failed ? 1 : 0);
}
