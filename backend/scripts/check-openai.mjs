#!/usr/bin/env node
// NUMA UK – diagnose OpenAI problems without the app. Run from the backend folder:
//   node scripts/check-openai.mjs
// Shows: which settings file and key (masked) are used, whether the updated lib files are installed,
// and the exact answer OpenAI gives to a tiny test request (costs a fraction of a cent).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(here, '.env');
console.log('Backend folder :', here);
console.log('.env file      :', fs.existsSync(envFile) ? 'found' : 'NOT FOUND  ← the key must be in backend\\.env (not .env.example)');
const env = {};
if (fs.existsSync(envFile)) for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}
const key = (process.env.OPENAI_API_KEY || env.OPENAI_API_KEY || '').trim();
const model = process.env.OPENAI_MODEL || env.OPENAI_MODEL || 'gpt-4.1-mini';
console.log('Key in use     :', key ? `${key.slice(0, 8)}…${key.slice(-4)} (length ${key.length})` : 'EMPTY');
if (/put_your|change-me/i.test(key)) console.log('                 ← this is still the example text, paste your real key');
if (/\s/.test(key)) console.log('                 ← the key contains a space – remove it');
console.log('Model          :', model);
const lib = path.join(here, 'lib', 'openai.mjs');
console.log('lib/openai.mjs :', fs.existsSync(lib) && fs.readFileSync(lib, 'utf8').includes('insufficient_quota') ? 'UPDATED version ✓' : 'OLD version ✗ (copy the new openai.mjs into backend\\lib)');
const extra = fs.readdirSync(path.join(here, 'lib')).filter(f => / \(\d\)\./.test(f));
if (extra.length) console.log('                 extra copies found:', extra.join(', '), '← rename them');

if (!key) process.exit(1);
async function call(p, body) {
  const r = await fetch('https://api.openai.com/v1' + p, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch { }
  return { status: r.status, org: r.headers.get('openai-organization'), project: r.headers.get('openai-project'), j };
}
console.log('\nTesting OpenAI …');
let t;
try { t = await call('/responses', { model, input: 'Reply with the single word OK.', max_output_tokens: 16 }); }
catch (e) { console.log('Could not reach api.openai.com – check the internet connection.', e.cause ? e.cause.code || '' : ''); process.exit(1); }
console.log('HTTP status    :', t.status, t.status === 200 ? '✓ the key works' : '✗');
if (t.org) console.log('Organisation   :', t.org);
if (t.project) console.log('Project        :', t.project);
if (t.status !== 200) {
  const e = (t.j && t.j.error) || {};
  console.log('OpenAI code    :', e.code || e.type || '-');
  console.log('OpenAI message :', (e.message || '').replace(key, '[key]'));
  if (/insufficient_quota/.test(e.code + e.type)) console.log('\n→ This key has no usable credit. Create the key in the organisation AND project that show the $ balance, put it in backend\\.env, restart.');
  if (t.status === 401) console.log('\n→ The key is wrong or was revoked. Copy it again.');
  if (/model/i.test(e.message || '')) console.log('\n→ Model not available for this key. Try OPENAI_MODEL=gpt-4o-mini in .env.');
}
