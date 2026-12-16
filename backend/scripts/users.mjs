#!/usr/bin/env node
// Manage NUMA accounts on the server (run inside the cloud shell / container).
//   node scripts/users.mjs list
//   node scripts/users.mjs add <username> --role parent|child
//   node scripts/users.mjs password <username>
//   node scripts/users.mjs disable <username> | enable <username>
// Passwords are read from the NUMA_PASSWORD env var or typed (hidden is not available
// in plain Node, so prefer: NUMA_PASSWORD='...' node scripts/users.mjs add ...).
import path from 'node:path';
import readline from 'node:readline/promises';
import { Auth } from '../lib/auth.mjs';

const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');
const auth = new Auth(DATA_DIR);
const [cmd, name, ...rest] = process.argv.slice(2);
const role = (rest.join(' ').match(/--role\s+(parent|child)/) || [])[1] || 'child';

async function askPassword() {
  if (process.env.NUMA_PASSWORD) return process.env.NUMA_PASSWORD;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const p = await rl.question('New password (min 8 chars): '); rl.close(); return p;
}
const find = n => { const u = auth.users().users.find(x => x.username === String(n || '').toLowerCase()); if (!u) { console.error('No such user:', n); process.exit(1); } return u; };

try {
  if (cmd === 'list') console.table(auth.users().users.map(Auth.publicUser));
  else if (cmd === 'add') console.log('Created', auth.createUser({ username: name, password: await askPassword(), role }));
  else if (cmd === 'password') { auth.setPassword(find(name).id, await askPassword()); console.log('Password changed; old sessions signed out.'); }
  else if (cmd === 'disable' || cmd === 'enable') console.log(auth.setDisabled(find(name).id, cmd === 'disable'));
  else { console.log('Usage: list | add <username> --role parent|child | password <username> | disable <username> | enable <username>'); process.exit(1); }
} catch (e) { console.error('Error:', e.message); process.exit(1); }
