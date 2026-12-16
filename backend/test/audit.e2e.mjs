// Click-audit: opens every screen of the app and clicks every button, reporting
// JavaScript errors and buttons that do nothing. Run: node test/audit.e2e.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright')); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'numa-audit-'));
execFileSync(process.execPath, ['scripts/build-web.mjs'], { cwd: ROOT });
const PORT = 42000 + Math.floor(Math.random() * 900);
const srv = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT), DATA_DIR: DATA, OPENAI_API_KEY: '' } });
await new Promise(r => srv.stdout.on('data', d => String(d).includes('backend') && r()));
const BASE = `http://127.0.0.1:${PORT}`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
let errors = [], dialogs = [];
page.on('pageerror', e => errors.push(e.message));
page.on('dialog', d => { dialogs.push(d.message()); d.type() === 'prompt' ? d.accept('1234') : d.accept(); });
await page.goto(BASE + '/');
await page.evaluate(() => { const d = NumaApp.data; d.parentPin = '1234'; NumaApp.save(); });

const states = [['home', ''], ['diary', ''], ['study', ''], ['school', ''], ['learn', ''], ['more', '']];
// discover sub-pages from My World and Learning Worlds
const subs = ['habits', 'goals', 'progress', 'reportGate', 'reports', 'routineEdit', 'settings', 'familyGate', 'family', 'games', 'rewards', 'cloud',
  'game:maths', 'game:scramble', 'game:sequence', 'game:draw', 'game:story', 'game:breathe', 'game:gratitude'];
const modules = await page.evaluate(() => { const ids = []; document.querySelectorAll('[onclick^="openModule("]').forEach(b => ids.push(b.getAttribute('onclick'))); return ids; });
await page.evaluate(() => setPage('learn'));
const modIds = await page.evaluate(() => [...document.querySelectorAll('[onclick^="openModule("]')].map(b => b.getAttribute('onclick').match(/openModule\('([^']+)'/)?.[1]).filter(Boolean));
for (const s of subs) states.push(['more', s]);
for (const m of modIds) states.push(['learn', 'module:' + m]);

const SKIP = /resetData|deleteDiary|removeTask|deleteHabit|removeRoutine|aiLogout|uiLogout|importData|exportData|exportReportCSV|saveCanvas|schoolExportPapers|removeReward|redeem|mathsStart|breatheStart|seqStart/;
async function go([pg, sub]) {
  await page.evaluate(([pg, sub]) => { setPage(pg); if (sub) NumaApp.go(sub); }, [pg, sub]);
  await page.waitForTimeout(60);
}
const report = [];
for (const st of states) {
  await go(st);
  const n = await page.evaluate(() => [...document.querySelectorAll('#view [onclick], #view button')].length);
  for (let k = 0; k < n; k++) {
    await go(st);
    const info = await page.evaluate(k => { const el = [...document.querySelectorAll('#view [onclick], #view button')][k]; if (!el) return null; return { oc: el.getAttribute('onclick') || '', text: (el.innerText || el.value || '').trim().slice(0, 40), disabled: el.disabled }; }, k);
    if (!info || info.disabled || SKIP.test(info.oc)) continue;
    // fill visible empty inputs so "save" buttons have something to save
    await page.evaluate(() => document.querySelectorAll('#view input:not([type]), #view input[type=text], #view textarea').forEach(i => { if (!i.value) i.value = 'Test 1'; }));
    const before = await page.evaluate(() => document.getElementById('view').innerHTML + '|' + localStorage.numa_world_v1);
    errors = []; dialogs = [];
    try { await page.evaluate(k => [...document.querySelectorAll('#view [onclick], #view button')][k].scrollIntoView({ block: 'center' }), k); await page.locator('#view [onclick], #view button').nth(k).click({ timeout: 1500 }); } catch (e) { report.push({ state: st.join('/'), button: info.text, onclick: info.oc, problem: 'not clickable: ' + e.message.split('\n')[0] }); continue; }
    await page.waitForTimeout(80);
    const after = await page.evaluate(() => document.getElementById('view').innerHTML + '|' + localStorage.numa_world_v1);
    if (errors.length) report.push({ state: st.join('/'), button: info.text, onclick: info.oc, problem: 'JS error: ' + errors.join(' | ') });
    else if (before === after && !dialogs.length && !/speakText|dictate|aiStartVoice|aiSpeakLast|colour|brush|startFocus|stopFocus/.test(info.oc)) report.push({ state: st.join('/'), button: info.text, onclick: info.oc, problem: 'no visible effect' });
  }
}
await browser.close(); srv.kill(); fs.rmSync(DATA, { recursive: true, force: true });
console.log(`Screens checked: ${states.length}. Problems: ${report.length}`);
for (const r of report) console.log(`- [${r.state}] "${r.button}" (${r.onclick.slice(0, 60)}) → ${r.problem}`);
process.exit(report.some(r => r.problem.startsWith('JS error')) ? 1 : 0);
