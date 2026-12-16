# Cloud deployment – Backend, Database & Storage

## Architecture

```
Android ആപ്പ് (offline UI, localStorage)  ──HTTPS──►  NUMA backend (Node 20, Docker)
Web/PWA (same domain, /api/...)          ──HTTPS──►        │
                                                           ├── DATA_DIR  (persistent disk /var/data)
                                                           └── OpenAI API (key server-ൽ മാത്രം)
```

### Database & storage configuration
പ്രത്യേക database server ആവശ്യമില്ല. എല്ലാം persistent disk-ലെ JSON files-ൽ, atomic write (temp file + fsync + rename) ഉപയോഗിച്ച്. ഒരു കുടുംബത്തിന്റെ ഉപയോഗത്തിന് ഇത് മതിയാകും; ചെലവും കുറവ്.

```
/var/data  (DATA_DIR – persistent volume)
├── book-index.json            textbook പട്ടിക
├── books/<id>.pdf             യഥാർത്ഥ textbook PDF-കൾ
├── saved-question-bank.json   ഉണ്ടാക്കിയ ചോദ്യപേപ്പറുകൾ (cache)
├── users.json                 accounts (scrypt password hash മാത്രം)
├── sessions.json              login sessions (token-ന്റെ SHA-256 മാത്രം)
├── userdata/<userId>/current.json + snapshots/   cloud backup (20 versions)
├── content/index.json + <pack>.json              download ചെയ്യാവുന്ന പാഠങ്ങൾ
├── usage.json                 ദിവസേനയുള്ള AI ഉപയോഗം (cost cap)
├── migration-report.json
└── backups/                   backup-data.mjs ഉണ്ടാക്കുന്ന .tar.gz
```

## Environment variables (Secrets)

| പേര് | ഉദാഹരണം | കുറിപ്പ് |
|---|---|---|
| `OPENAI_API_KEY` | `sk-...` | **Secret ആയി മാത്രം.** ആപ്പിലോ git-ലോ ഒരിക്കലും ഇടരുത് |
| `OPENAI_MODEL` | `gpt-4.1-mini` | PDF input + vision പിന്തുണയുള്ള model |
| `DATA_DIR` | `/var/data` | persistent disk mount path |
| `PORT` | `3000` | platform നൽകുന്നത് |
| `MAX_PDF_MB` | `50` | |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | `parent` / നീണ്ട password | ആദ്യ start-ൽ parent account ഉണ്ടാക്കും; പിന്നീട് നീക്കം ചെയ്യുക |
| `CORS_ORIGINS` | `https://appassets.androidplatform.net` | Android ആപ്പിന്റെ origin – മാറ്റരുത് |
| `TRUST_PROXY` | `1` | Render/Railway/Fly പോലുള്ള proxy-ക്ക് പിന്നിൽ |
| `DAILY_AI_LIMIT` | `200` | ദിവസത്തെ ആകെ AI calls പരിധി |
| `QUIZ_GENERATE_PER_HOUR`, `AI_CHAT_PER_HOUR` | `10`, `40` | ഓരോ user-നും |

## Option A – Render (ശുപാർശ)

1. Code ഒരു **private** GitHub repo-യിലേക്ക് push ചെയ്യുക (ZIP മുഴുവൻ).
2. Render → **New → Web Service** → repo തിരഞ്ഞെടുക്കുക.
   - Root directory: `backend`
   - Runtime: **Docker**
   - Instance type: **Starter** (Free അല്ല – Free-ൽ disk ഇല്ല)
3. **Disks → Add disk**: Mount path `/var/data`, size 5 GB (PDF-കളുടെ വലിപ്പം അനുസരിച്ച്).
4. **Environment** → മുകളിലെ variables ചേർക്കുക (`OPENAI_API_KEY` secret ആയി).
5. Deploy ചെയ്യുന്നതിന് മുമ്പ് web UI files `backend/public`-ൽ ഉണ്ടെന്ന് ഉറപ്പാക്കുക:
   ```bash
   cd backend && node scripts/build-web.mjs && git add public && git commit -m "web build"
   ```
6. Deploy കഴിഞ്ഞ് `https://<your-app>.onrender.com/api/health` തുറക്കുക → `"ok": true, "aiConfigured": true, "storage": "ok"`.
7. Textbooks migrate ചെയ്യുക (`docs/MIGRATION.md`), ശേഷം `ADMIN_PASSWORD` env variable നീക്കം ചെയ്യുക.
8. HTTPS Render സ്വയം നൽകുന്നു. Custom domain വേണമെങ്കിൽ Settings → Custom Domains.

## Option B – സ്വന്തം VPS (Docker + Caddy, സ്വയം HTTPS)

```bash
# server-ൽ (Ubuntu): Docker install ചെയ്ത ശേഷം
docker build -t numa-backend ./backend
docker volume create numa-data
docker run -d --name numa --restart unless-stopped -p 127.0.0.1:3000:3000 \
  -v numa-data:/var/data --env-file /root/numa.env numa-backend
# Caddyfile:  numa.example.in { reverse_proxy 127.0.0.1:3000 }
```
`/root/numa.env`-ൽ മുകളിലെ variables (chmod 600).

## Security (ഇതിനകം നടപ്പാക്കിയത്)

- HTTPS മാത്രം (Android-ൽ cleartext നിരോധിച്ചിരിക്കുന്നു), HSTS, CSP, nosniff, frame-deny headers
- എല്ലാ data/AI routes-ഉം login ആവശ്യപ്പെടുന്നു; upload/admin parent-ന് മാത്രം
- Login rate limit (15 മിനിറ്റിൽ 10 ശ്രമം), API rate limit, request size limits, PDF magic-byte validation
- OpenAI request timeout, ഒരേ സമയം വരുന്ന ഒരേ request-ന് ഒറ്റ AI call, ദിവസ cost cap
- Logs-ൽ key/token redaction; key ഒരിക്കലും response-ൽ ഇല്ല (test ചെയ്തു)
- Docker container non-root user ആയി പ്രവർത്തിക്കുന്നു
- കുട്ടികൾക്കുള്ള AI: system prompt safety rules + OpenAI moderation (സൗജന്യം) input-ൽ

## Backup & restore

```bash
# Render Shell / VPS container-ൽ
node scripts/backup-data.mjs backup          # /var/data/backups/numa-data-<time>.tar.gz
node scripts/backup-data.mjs restore <file> --yes
```
**ഓരോ deploy-ക്ക് മുമ്പും** backup എടുത്ത് ഒരു കോപ്പി server-ന് പുറത്ത് (ലാപ്ടോപ്പ്/Google Drive) download ചെയ്ത് സൂക്ഷിക്കുക. കുട്ടിയുടെ ആപ്പ് ഡാറ്റ ആപ്പിനുള്ളിലെ "Cloud account → Restore an older backup" വഴിയും, Settings → Export backup (JSON file) വഴിയും തിരികെ കൊണ്ടുവരാം.

## Accounts

```bash
NUMA_PASSWORD='long-password' node scripts/users.mjs add numa --role child
node scripts/users.mjs list
node scripts/users.mjs password numa        # മാറ്റുമ്പോൾ പഴയ sessions sign out ആകും
node scripts/users.mjs disable numa
```
ആപ്പിൽ നിന്നും: parent account-ൽ sign in → My World → Cloud account → "add a child account".
