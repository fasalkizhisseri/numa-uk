# Testing report – 15 Dec 2026

## ചുരുക്കം

| പരിശോധന | ഫലം | എവിടെ |
|---|---|---|
| Backend acceptance tests (brief-ലെ 10 tests + അധിക സുരക്ഷാ tests) | ✅ **18 / 18 pass** | Linux, Node 22, fake OpenAI server |
| ആപ്പ് UI – ഫോൺ വലിപ്പം (412×915), Chromium | ✅ **26 / 26 pass** (3 തവണ തുടർച്ചയായി) | Playwright |
| Backup / restore script, users script | ✅ pass | manual run |
| Android XML files | ✅ valid | parser |
| **Android APK compile** | ❌ **നടത്തിയിട്ടില്ല** | ഈ environment-ൽ Android SDK ഇല്ല |
| **യഥാർത്ഥ ഫോണിൽ install** | ❌ **നടത്തിയിട്ടില്ല** | GitHub Actions `install-test` job emulator-ൽ ഇത് ചെയ്യും |
| യഥാർത്ഥ OpenAI + യഥാർത്ഥ Kerala textbook PDF | ❌ **നടത്തിയിട്ടില്ല** | API key-യും PDF-കളും ലഭ്യമല്ലായിരുന്നു |

"Fake OpenAI" = OpenAI-ന്റെ അതേ രൂപത്തിൽ മറുപടി നൽകുന്ന ഒരു local test server. ഇതുവഴി ഓരോ AI call-ഉം എണ്ണാനും ചെലവില്ലാതെ test ചെയ്യാനും കഴിഞ്ഞു. യഥാർത്ഥ ചോദ്യങ്ങളുടെ *ഗുണനിലവാരം* deploy കഴിഞ്ഞ് യഥാർത്ഥ PDF ഉപയോഗിച്ച് പരിശോധിക്കണം.

## Brief-ലെ acceptance tests

| # | Test | ഫലം |
|---|---|---|
| 1 | ആപ്പ് തുറക്കുന്നു; നിലവിലുള്ള UI നഷ്ടപ്പെട്ടിട്ടില്ല | ✅ |
| 2 | `/api/health` OK | ✅ (key പുറത്തുവരുന്നില്ല) |
| 3 | `/api/books` എല്ലാ migrated textbooks-ഉം | ✅ 4/4 (duplicate അടയാളപ്പെടുത്തി, missing PDF report ചെയ്തു) |
| 4 | page 10-20 + 10 → കൃത്യം 10 | ✅ MCQ + T/F + short answer, ഓരോന്നിനും answer/explanation/chapter/source note |
| 5 | അതേ request → `cached: true`, OpenAI call ഇല്ല | ✅ (AI call count മാറിയില്ല) |
| 6 | 20 questions → കൃത്യം 20, cache key വേറെ | ✅ |
| 7 | Answer submit → local grading, OpenAI call ഇല്ല | ✅ server-ലും ഫോണിലും (offline) |
| 8 | Restart → books, saved papers നിലനിൽക്കുന്നു | ✅ (server process നിർത്തി വീണ്ടും തുടങ്ങി; accounts, backups ഉൾപ്പെടെ) |
| 9 | തെറ്റായ / കണ്ടെത്താനാകാത്ത page range → വ്യക്തമായ error | ✅ `abc`, `20-10`, `1-200`, count 15 → 400; AI "not found" → 422; പരിധിക്ക് പുറത്തെ പേജ് ഉദ്ധരിച്ചാൽ → 502; എണ്ണം കുറഞ്ഞാൽ → 502; PDF ഇല്ല → 409. ഒന്നും save ചെയ്തില്ല |
| 10 | API key browser source, bundle, logs-ൽ ഇല്ല | ✅ public files, server logs, DATA_DIR, API responses – എല്ലാം പരിശോധിച്ചു. Android build-ഉം CI-യും APK-ക്കുള്ളിൽ key ഉണ്ടോ എന്ന് പരിശോധിക്കുന്നു |

## അധിക backend tests
- Migration: dry run ഒന്നും എഴുതുന്നില്ല; Windows `storagePath`; duplicate; missing PDF; source files മാറ്റമില്ല ✅
- പഴയ server-ന്റെ en-dash key (`30–31`) ഉള്ള saved paper AI call ഇല്ലാതെ വീണ്ടും ഉപയോഗിക്കുന്നു ✅
- Login ഇല്ലാതെ 401; തെറ്റായ password 401; child upload ചെയ്താൽ 403 ✅
- ഒരേ സമയം 3 ഒരേ requests → ഒറ്റ AI call ✅
- Parent PDF upload persistent disk-ൽ; PDF അല്ലാത്ത file reject ✅
- NUMA AI chat; moderation flag ചെയ്താൽ സുരക്ഷിത മറുപടി (Childline 1098 / Tele-MANAS 14416) ✅
- Cloud backup: save, മറ്റൊരു device-ൽ നിന്നുള്ള conflict (409), snapshots, പഴയ version restore, മറ്റൊരു user-ന് കാണാൻ കഴിയില്ല ✅
- Backend-ഉം ആപ്പും ഒരേ grader file ഉപയോഗിക്കുന്നു; "B", "ശരി", "mitochondria!" പോലുള്ള ഉത്തരങ്ങൾ ശരിയായി ✅

## ആപ്പ് UI tests (phone viewport) – `docs/ui-results.json`, screenshots `docs/screenshots/`
Home (നിലവിലുള്ള UI) · Diary save (offline) · മലയാളം switch · sign-out ആയിരിക്കുമ്പോൾ School Revision sign-in ആവശ്യപ്പെടുന്നു · Secure sign-in · sign-in-ന് ശേഷം ആദ്യ cloud backup · 10 ചോദ്യങ്ങൾ + "Newly generated" · 10/10 grading, AI call ഇല്ല · അതേ request → "Saved paper", AI call ഇല്ല · 20 ചോദ്യങ്ങൾ വേറെ · **Offline badge + offline saved paper + ഫോണിൽ grading** · Games World offline · Maths Sprint · Word Scramble · Breathing · Drawing pad · Rewards & badges · Android back button logic · Cloud backup-ൽ diary + saved papers · **പുതിയ ഫോണിൽ sign-in → diary + papers തിരികെ** · NUMA AI chat · JavaScript errors ഇല്ല — എല്ലാം ✅

## കണ്ടെത്തി ശരിയാക്കിയ നിലവിലുള്ള bugs
1. School Revision: ഉത്തരം തിരഞ്ഞെടുത്താലും എപ്പോഴും "Please answer every question" (answers object window-ൽ പഴയ reference-ലേക്ക് എഴുതിയിരുന്നു).
2. True/False, short-answer ചോദ്യങ്ങൾക്ക് ഉത്തരം നൽകാൻ input ഇല്ലായിരുന്നു.
3. Result-ൽ feedback `[object Object]` ആയി കാണിച്ചിരുന്നു; ഇപ്പോൾ ഓരോ ചോദ്യത്തിനും ശരിയുത്തരം, explanation, page.
4. Bottom tab "school" lowercase ആയിരുന്നു (translation key ഇല്ലായിരുന്നു).
5. `/api/login`, `/api/logout`, `/api/ai` frontend വിളിച്ചിരുന്നെങ്കിലും backend-ൽ ഇല്ലായിരുന്നു.
6. പഴയ backend ആർക്കും login ഇല്ലാതെ AI generation (പണച്ചെലവ്) ചെയ്യാൻ അനുവദിച്ചിരുന്നു; PDF upload-ഉം തുറന്നതായിരുന്നു.

## ഇനി നടത്തേണ്ട tests (deploy-ന് ശേഷം)
1. GitHub Actions run: build + emulator install test → screenshot പരിശോധിക്കുക.
2. യഥാർത്ഥ ഫോണിൽ (Android 10+ ഉം Android 7/8 ഉം ഉണ്ടെങ്കിൽ) install, Malayalam font, keyboard, back button, backup export/import.
3. യഥാർത്ഥ server-ൽ ഓരോ subject-നും ഒരു 10-ചോദ്യ paper; ചോദ്യങ്ങൾ ആ printed pages-ൽ നിന്നാണെന്ന് പുസ്തകം നോക്കി ഉറപ്പാക്കുക; OpenAI dashboard-ൽ ചെലവ്.
4. Server restart/redeploy ചെയ്ത് books + papers നിലനിൽക്കുന്നുവെന്ന് ഉറപ്പാക്കുക.

## Tests വീണ്ടും run ചെയ്യാൻ
```bash
cd backend && npm test                       # 18 backend tests
node test/ui.e2e.mjs ./shots                 # UI tests (Playwright + Chromium വേണം)
```

---
## v2.3 പരിശോധന (16 Dec 2026)
| പരിശോധന | ഫലം |
|---|---|
| Backend tests | ✅ 18 / 18 |
| ആപ്പ് UI tests (phone size) | ✅ 32 / 32 |
| Click-audit: 37 സ്ക്രീനുകളിലെ എല്ലാ ബട്ടണുകളും | ✅ JavaScript error ഇല്ല; ഫലമില്ലാത്ത ബട്ടൺ ഇല്ല (sign-in ഇല്ലാതെ "Refresh textbooks", canvas "Clear" – പ്രതീക്ഷിച്ചത്) |
| Maths generator: 3,000 papers × 20 ചോദ്യങ്ങൾ, ശരിയുത്തരങ്ങൾ grader വഴി | ✅ 60,000/60,000 ശരി |
| English / Science / Social banks – ഉത്തരസൂചിക | ✅ എല്ലാം ശരി |
| Android build / ഫോണിൽ install (v2.3) | ⏳ GitHub Actions + `tools/install-on-phone.bat` |
