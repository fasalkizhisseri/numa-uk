# NUMA UK – My World Teen Edition (Android + Cloud) · v2.0.0

നിലവിലുള്ള NUMA UK ആപ്പിനെ **Android ആപ്പ് + സുരക്ഷിത Cloud backend** ആക്കി മാറ്റിയ source package. നിലവിലുള്ള UI, diary, learning worlds, habits, goals, family view, reports, profile എന്നിവ അതേപടി നിലനിർത്തി; ആവശ്യമായ ഇടങ്ങളിൽ മാത്രം മാറ്റം വരുത്തി.

## ⚠️ ആദ്യം വായിക്കുക – ഇപ്പോഴത്തെ സ്ഥിതി

| ഭാഗം | സ്ഥിതി |
|---|---|
| Backend (Node.js) | ✅ പൂർത്തിയായി, **18/18 acceptance tests pass** |
| Frontend (ആപ്പ് UI) | ✅ പൂർത്തിയായി, ഫോൺ വലിപ്പത്തിലുള്ള browser-ൽ **26/26 UI checks pass** |
| Android project source | ✅ എഴുതി; ❌ **ഇതുവരെ compile ചെയ്തിട്ടില്ല** (ഈ build environment-ൽ Android SDK ഇല്ലായിരുന്നു) |
| APK / AAB | ⏳ GitHub Actions വഴി നിങ്ങളുടെ GitHub account-ൽ build ആകും (`docs/ANDROID_BUILD.md`) |
| Cloud deployment | ⏳ നിങ്ങളുടെ hosting account-ഉം അംഗീകാരവും വേണം (`docs/CLOUD_DEPLOYMENT.md`) |
| പഴയ textbook PDF-കൾ + `book-index.json` | ❌ **ZIP-ൽ ഇല്ല** – പഴയ server-ൽ നിന്ന് migrate ചെയ്യണം (`docs/MIGRATION.md`) |

അംഗീകാരം ആവശ്യമുള്ള കാര്യങ്ങളും ചെലവുകളും: **`docs/APPROVALS_NEEDED.md`**

## ഫോൾഡർ ഘടന

```
backend/            Node.js 20+ cloud server (third-party dependency ഇല്ല)
  server.mjs        API routes + static web hosting
  lib/              auth, quiz/School Revision, OpenAI client, sync, grader
  scripts/          migrate-books, users, backup-data, build-web
  test/             acceptance.test.mjs (npm test), ui.e2e.mjs (browser test)
  Dockerfile
frontend/www/       ആപ്പ് UI (Android-ലും web-ലും ഒരേ files)
  index.html        നിലവിലുള്ള NUMA UK UI (ചെറിയ മാറ്റങ്ങൾ മാത്രം)
  numa-cloud.js     sign-in, cloud backup/sync, content packs
  numa-games.js     Games World, Rewards & badges
  grader.js         offline/online ഒരേ grading logic
android/            Android Studio / Gradle project (WebView, offline assets)
.github/workflows/  APK + AAB build, backend tests, emulator install test
docs/               deployment, migration, Android build, updates, test report
```

## Modules

1. **Personal Diary** – നിലവിലുള്ളത് (offline). Story Spark കഥകളും Kind Thoughts-ഉം പുതുതായി.
2. **Learning Modules** – നിലവിലുള്ള 12 learning worlds + quick quiz; cloud-ൽ നിന്ന് download ചെയ്യാവുന്ന content packs (offline-ൽ ലഭ്യം).
3. **Kerala State Syllabus textbook learning** + 4. **AI School Revision** – subject → printed page range → 10/20 → Generate. MCQ / True-False / Short answer. Saved Question Bank, server-ലും ഫോണിലും saved papers, AI ഇല്ലാതെ grading.
5. **Games World** – Brain training (Memory Match, Maths Sprint, Word Scramble, Number Memory), Creative (Drawing Pad, Story Spark), Relax (Calm Breathing, Kind Thoughts). എല്ലാം offline. ദിവസം 15 star പരിധി.
6. **Daily Tasks** – നിലവിലുള്ള study planner, daily routine, habits.
7. **Rewards** – stars, levels, 12 badges, രക്ഷിതാവ് Family PIN വഴി ചേർക്കുന്ന "reward shop".
8. **Progress Tracking** – നിലവിലുള്ള progress/reports + School Revision attempts.
9. **Secure Login & Profile** – scrypt password hashing, bearer token sessions, parent/child roles, password change.
10. **Cloud Backup & Sync** – auto backup, version conflict detection, 20 പഴയ versions restore.

## വേഗത്തിൽ local-ൽ പരീക്ഷിക്കാൻ

```bash
cd backend
cp .env.example .env          # OPENAI_API_KEY, ADMIN_USERNAME, ADMIN_PASSWORD നൽകുക
node scripts/build-web.mjs    # frontend/www → backend/public
npm start                     # http://localhost:3000
npm test                      # acceptance tests (fake OpenAI – ചെലവില്ല)
```
`npm install` ആവശ്യമില്ല – backend-ന് പുറത്തുനിന്നുള്ള package-കൾ ഒന്നുമില്ല.
