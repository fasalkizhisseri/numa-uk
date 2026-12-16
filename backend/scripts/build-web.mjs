#!/usr/bin/env node
// Copy the app (frontend/www) into backend/public for same-origin web hosting,
// keep the shared grader in sync, and refuse to continue if a secret leaked into the app.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const WWW = path.resolve(here, '../../frontend/www');
const PUB = path.resolve(here, '../public');
const GRADER = path.resolve(here, '../lib/grader.cjs');

function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]); }
const files = walk(WWW);
const leak = /sk-(proj-)?[A-Za-z0-9_\-]{20,}|OPENAI_API_KEY\s*[:=]\s*['"][^'"]+/;
for (const f of files) if (/\.(html|js|json|webmanifest)$/.test(f) && leak.test(fs.readFileSync(f, 'utf8'))) { console.error('STOP: something that looks like an API key is inside', f); process.exit(1); }
fs.rmSync(PUB, { recursive: true, force: true });
for (const f of files) { const t = path.join(PUB, path.relative(WWW, f)); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(f, t); }
fs.copyFileSync(path.join(WWW, 'grader.js'), GRADER);
console.log(`Copied ${files.length} files to backend/public and synced lib/grader.cjs`);
