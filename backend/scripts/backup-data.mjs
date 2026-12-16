#!/usr/bin/env node
// Back up or restore the whole persistent DATA_DIR (books, index, question bank,
// accounts, user backups) as a .tar.gz using the system `tar`.
//   node scripts/backup-data.mjs backup  [--out /var/data/backups]   -> numa-data-YYYY-MM-DD....tar.gz
//   node scripts/backup-data.mjs restore <file.tar.gz> --yes         -> current data is first backed up
// Run `backup` before every deploy and keep a copy OFF the server (download it).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');
const [cmd, file] = process.argv.slice(2);
const outIdx = process.argv.indexOf('--out');
const OUT = path.resolve(outIdx > 0 ? process.argv[outIdx + 1] : path.join(DATA_DIR, 'backups'));

function backup() {
  fs.mkdirSync(OUT, { recursive: true });
  const name = `numa-data-${new Date().toISOString().replace(/[:.]/g, '-')}.tar.gz`;
  const dest = path.join(OUT, name);
  execFileSync('tar', ['-czf', dest, '--exclude=./backups', '--exclude=./tmp', '-C', DATA_DIR, '.']);
  const list = fs.readdirSync(OUT).filter(f => /^numa-data-.*\.tar\.gz$/.test(f)).sort();
  for (const f of list.slice(0, Math.max(0, list.length - 10))) fs.unlinkSync(path.join(OUT, f));
  console.log('Backup written:', dest, `(${(fs.statSync(dest).size / 1048576).toFixed(1)} MB)`);
  return dest;
}

if (cmd === 'backup') backup();
else if (cmd === 'restore') {
  if (!file || !fs.existsSync(file)) { console.error('Give an existing .tar.gz file.'); process.exit(1); }
  if (!process.argv.includes('--yes')) { console.error('Restore replaces files in DATA_DIR. Re-run with --yes. (A backup of the current data is made first.)'); process.exit(1); }
  const safety = backup();
  execFileSync('tar', ['-xzf', path.resolve(file), '-C', DATA_DIR]);
  console.log('Restored from', file, '\nPrevious data saved in', safety, '\nRestart the server now.');
} else { console.log('Usage: backup [--out DIR] | restore <file.tar.gz> --yes'); process.exit(1); }
