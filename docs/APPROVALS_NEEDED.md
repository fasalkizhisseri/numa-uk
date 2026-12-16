# അംഗീകാരം / നടപടി ആവശ്യമുള്ള കാര്യങ്ങൾ

Project "പൂർത്തിയായി" എന്ന് പറയുന്നതിന് മുമ്പ് താഴെയുള്ളവ നിങ്ങൾ തീരുമാനിക്കുകയോ നൽകുകയോ ചെയ്യണം.

## 1. ലഭ്യമല്ലാത്ത files (നിർബന്ധം)

| File | എവിടെ നിന്ന് | എന്തിന് |
|---|---|---|
| പഴയ `book-index.json` | ഇപ്പോൾ പ്രവർത്തിക്കുന്ന പഴയ backend-ന്റെ data folder (സാധാരണയായി `./data/`) | ഏതൊക്കെ പുസ്തകങ്ങൾ ഉണ്ടെന്ന് |
| എല്ലാ textbook PDF-കളും | പഴയ backend-ന്റെ `data/books/` (അല്ലെങ്കിൽ `storagePath` കാണിക്കുന്ന ഇടം) | ചോദ്യങ്ങൾ ഉണ്ടാക്കാൻ യഥാർത്ഥ PDF വേണം |
| പഴയ `saved-question-bank.json` (ഉണ്ടെങ്കിൽ) | അതേ data folder | ഇതിനകം ഉണ്ടാക്കിയ papers വീണ്ടും പണം ചെലവാക്കാതെ ഉപയോഗിക്കാൻ |

ഇവ ഇല്ലാതെ textbooks migrate ചെയ്തു എന്ന് പറയാൻ കഴിയില്ല. PDF ഇല്ലാത്ത പുസ്തകം ആപ്പിൽ കാണിക്കും, പക്ഷേ "PDF not in cloud storage" എന്ന വ്യക്തമായ error നൽകും – ചോദ്യങ്ങൾ കെട്ടിച്ചമയ്ക്കില്ല.

⚠️ പഴയ server OpenAI-ൽ upload ചെയ്ത PDF-കൾ (file IDs) തിരികെ download ചെയ്യാൻ OpenAI സാധാരണ അനുവദിക്കാറില്ല. അതിനാൽ PDF-ന്റെ യഥാർത്ഥ കോപ്പി നിങ്ങളുടെ കൈവശം / പഴയ server-ൽ ഉണ്ടെന്ന് ഉറപ്പാക്കുക.

## 2. വേണ്ട accounts

| Account | എന്തിന് | ചെലവ് |
|---|---|---|
| **GitHub** (സൗജന്യം) | APK/AAB build ചെയ്യാൻ (GitHub Actions) | Private repo-യിൽ ഓരോ മാസവും ഒരു നിശ്ചിത free build minutes ഉണ്ട്; ഈ project-ന് സാധാരണ മതിയാകും |
| **Cloud hosting** (ഉദാ. Render) | Backend + persistent disk | താഴെ കാണുക |
| **OpenAI API** (ഇതിനകം ഉണ്ട്) | ചോദ്യ നിർമ്മാണം, NUMA AI chat | ഉപയോഗം അനുസരിച്ച് |
| **Google Play Console** (Play Store-ൽ ഇടണമെങ്കിൽ മാത്രം) | AAB upload | ഒറ്റത്തവണ US$25; ID verification വേണം; personal account-ന് closed testing നിബന്ധനകൾ ഉണ്ട് |
| Domain (ഐച്ഛികം) | `numa.yourdomain.in` പോലെ | വർഷം ഏകദേശം ₹800–1,500 |

## 3. ഏകദേശ മാസച്ചെലവ് (Dec 2026-ലെ പ്രസിദ്ധീകൃത നിരക്കുകൾ – മാറാം)

**Render (ശുപാർശ):** Starter web service മാസം $7 + persistent disk GB-ക്ക് മാസം $0.25. Free plan ഉപയോഗിക്കരുത് – അതിൽ persistent disk ചേർക്കാൻ കഴിയില്ല; restart-ൽ PDF-കളും papers-ഉം നഷ്ടപ്പെടും.
- 5 GB disk ആണെങ്കിൽ: $7 + $1.25 ≈ **$8.25/മാസം (ഏകദേശം ₹700)**

**OpenAI (`gpt-4.1-mini`):** input 1M tokens-ന് $0.40, output 1M tokens-ന് $1.60.
- **പ്രധാനം:** ഓരോ *പുതിയ* paper-നും backend മുഴുവൻ textbook PDF-ഉം (text + page images) അയയ്ക്കുന്നു (പഴയ server-ഉം ഇങ്ങനെയായിരുന്നു). 150 പേജ് പുസ്തകത്തിന് ഒരു generation-ന് ഏകദേശം $0.05–0.20 (₹4–17) ആകാം – കൃത്യമായ സംഖ്യ PDF-നെ ആശ്രയിച്ചിരിക്കും. ആദ്യ ചില papers-ന് ശേഷം OpenAI usage dashboard-ൽ പരിശോധിക്കുക.
- Saved paper വീണ്ടും തുറക്കൽ, grading, offline features → **ചെലവ് ഇല്ല**.
- Chat (NUMA AI) ഒരു സന്ദേശത്തിന് സാധാരണ ഒരു രൂപയിൽ താഴെ.
- സുരക്ഷാ പരിധികൾ (`.env`-ൽ മാറ്റാം): ദിവസം 200 AI calls (`DAILY_AI_LIMIT`), user-ന് മണിക്കൂറിൽ 10 പുതിയ papers, 40 chat സന്ദേശങ്ങൾ. **OpenAI dashboard-ൽ monthly budget limit കൂടി സെറ്റ് ചെയ്യാൻ ശുപാർശ ചെയ്യുന്നു.**

## 4. നിങ്ങൾ തീരുമാനിക്കേണ്ടത്

1. **Hosting provider** – Render (എളുപ്പം) അല്ലെങ്കിൽ സ്വന്തം VPS. Approve ചെയ്താൽ `docs/CLOUD_DEPLOYMENT.md` പിന്തുടരുക.
2. **Server address** – ഉദാ. `https://numa-uk.onrender.com`. ഇത് APK-ക്കുള്ളിൽ build ചെയ്യുന്നു (`NUMA_API_BASE`). പിന്നീട് മാറ്റിയാൽ പുതിയ APK വേണം.
3. **App ID `uk.numa.myworld`** – Play Store-ൽ ഇട്ടശേഷം ഒരിക്കലും മാറ്റാൻ കഴിയില്ല. വേറെ വേണമെങ്കിൽ ആദ്യ release-ന് മുമ്പ് പറയുക.
4. **Signing key** – നിങ്ങൾ ഉണ്ടാക്കി സുരക്ഷിതമായി സൂക്ഷിക്കണം (`docs/ANDROID_BUILD.md`). നഷ്ടപ്പെട്ടാൽ അതേ ആപ്പ് update ചെയ്യാൻ കഴിയില്ല.
5. **Diary cloud backup** – Diary cloud server-ലേക്ക് backup ചെയ്യുന്നത് HTTPS വഴി, ആ account-ന് മാത്രം കാണാവുന്ന രീതിയിൽ. Server-ൽ diary encrypted-at-rest അല്ല (server admin-ന് വായിക്കാം). ഇത് സ്വീകാര്യമാണോ എന്ന് തീരുമാനിക്കുക; അല്ലെങ്കിൽ Cloud account പേജിൽ auto backup ഓഫ് ചെയ്യാം.
6. **Play Store വിതരണം** – കുട്ടികൾക്കുള്ള ആപ്പ് ആയതിനാൽ Play Console-ൽ Target audience, Families policy, Data safety form, privacy policy URL എന്നിവ പൂരിപ്പിക്കണം. APK നേരിട്ട് വീട്ടിലെ ഫോണുകളിൽ മാത്രം install ചെയ്യാനാണെങ്കിൽ ഇത് വേണ്ട.

## 5. അറിഞ്ഞിരിക്കേണ്ട പരിമിതികൾ

- Android project ഇവിടെ compile ചെയ്തിട്ടില്ല. ആദ്യ GitHub Actions build-ൽ പിശക് വന്നാൽ log അയച്ചുതരിക – ശരിയാക്കാം.
- Android WebView-ൽ browser voice typing (Web Speech) ലഭ്യമല്ല; diary-യിൽ ഫോൺ keyboard-ലെ mic ഉപയോഗിക്കാം (ആപ്പ് ഇത് പറയുന്നുണ്ട്).
- OpenAI PDF input-ന് ഒരു request-ൽ file size/page പരിധികളുണ്ട്. വളരെ വലിയ textbook PDF ആണെങ്കിൽ generation പരാജയപ്പെടാം; അപ്പോൾ PDF ഭാഗങ്ങളായി (Part 1, Part 2) upload ചെയ്യുക.
- Family PIN നിലവിലുള്ളതുപോലെ ഒരു ലളിത screen lock മാത്രമാണ്; യഥാർത്ഥ സുരക്ഷ cloud login-നാണ്.
