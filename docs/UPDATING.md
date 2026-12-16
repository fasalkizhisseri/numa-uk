# ഭാവിയിൽ ആപ്പ് update ചെയ്യുന്ന വിധം

## UI / ആപ്പ് മാറ്റങ്ങൾ (diary, games, പുതിയ പേജുകൾ)

1. `frontend/www/` files മാറ്റുക (പ്രധാനം `index.html`; പുതിയ modules `numa-games.js`, cloud ഭാഗം `numa-cloud.js`).
2. Local test: `cd backend && node scripts/build-web.mjs && npm start` → browser-ൽ `http://localhost:3000` (Chrome DevTools-ൽ phone view).
3. `npm test` (backend) + `node test/ui.e2e.mjs` (Playwright ഉണ്ടെങ്കിൽ).
4. **Web:** `build-web.mjs` run ചെയ്ത് `backend/public` commit → server redeploy.
5. **Android:** `android/gradle.properties`-ൽ `VERSION_NAME` മാറ്റുക (ഉദാ. 2.1.0). GitHub Actions-ൽ `VERSION_CODE` ഓരോ run-നും സ്വയം കൂടും. Push → പുതിയ APK/AAB.
6. ഫോണിൽ പുതിയ release APK പഴയതിന് മുകളിൽ install ചെയ്യുക (ഒരേ signing key ആണെങ്കിൽ diary/progress നഷ്ടപ്പെടില്ല).

⚠️ ഒരിക്കലും മാറ്റരുത്: `applicationId` (`uk.numa.myworld`), signing key, `MainActivity`-ലെ `appassets.androidplatform.net/assets/www/` address (മാറ്റിയാൽ ഫോണിലെ localStorage ഡാറ്റ കാണാതാകും), localStorage keys (`numa_world_v1`, `numa_school_v1`).

## Backend മാറ്റങ്ങൾ

1. `backend/` മാറ്റി `npm test` pass ആകുന്നുവെന്ന് ഉറപ്പാക്കുക.
2. Server-ൽ backup: `node scripts/backup-data.mjs backup` (download ചെയ്ത് സൂക്ഷിക്കുക).
3. Push → Render സ്വയം redeploy (അല്ലെങ്കിൽ VPS-ൽ `docker build` + `docker run` വീണ്ടും). `/var/data` disk അതേപടി നിലനിൽക്കും.
4. `/api/health` പരിശോധിക്കുക.

## പുതിയ textbook ചേർക്കാൻ

Parent token ഉപയോഗിച്ച് upload API (`docs/MIGRATION.md`, curl ഉദാഹരണം). കുട്ടിയുടെ ആപ്പിൽ "↻ Refresh textbooks".

## പുതിയ learning content (offline packs)

`/var/data/content/index.json`:
```json
{ "packs": [ { "id": "english-idioms-1", "title": "English Idioms 1", "description": "10 everyday idioms", "version": 1 } ] }
```
`/var/data/content/english-idioms-1.json`:
```json
{ "id": "english-idioms-1", "title": "English Idioms 1", "description": "10 everyday idioms",
  "lessons": [ { "title": "Break the ice", "body": "Meaning: ...\nമലയാളം: ..." } ] }
```
ആപ്പിൽ: Cloud account → "Check for content" → Download → Learning Worlds-ൽ offline ആയി കാണാം. (Textbook content ഇവിടെ copy ചെയ്യരുത് – സ്വന്തമായി എഴുതിയ ഉള്ളടക്കം മാത്രം.)

## AI model മാറ്റാൻ

`OPENAI_MODEL` env variable മാറ്റി restart. PDF (text + images) input പിന്തുണയുള്ള model ആയിരിക്കണം. പുതിയ model-ൽ ആദ്യം ഒരു paper ഉണ്ടാക്കി ഗുണനിലവാരവും ചെലവും പരിശോധിക്കുക. (പഴയ saved papers അതേപടി തുടരും.)

## ചെലവ് കുറയ്ക്കാനുള്ള അടുത്ത പടി (ഐച്ഛികം)

ഇപ്പോൾ ഓരോ പുതിയ paper-നും മുഴുവൻ PDF അയയ്ക്കുന്നു. ഓരോ പുസ്തകത്തിനും "printed page 1 = PDF page N" എന്ന offset ഒരിക്കൽ രേഖപ്പെടുത്തിയാൽ, ആവശ്യമായ പേജുകൾ മാത്രം മുറിച്ച് അയയ്ക്കാം – ചെലവ് വലിയ തോതിൽ കുറയും, വലിയ PDF പരിധി പ്രശ്നവും ഒഴിവാകും. വേണമെങ്കിൽ ഇത് ചേർക്കാം.
