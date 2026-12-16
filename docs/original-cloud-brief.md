# NUMA UK – Cloud AI Application Build Brief

## ലക്ഷ്യം
നിലവിലുള്ള NUMA UK / My World Teen Edition ആപ്പിനെ Cloud-ൽ പ്രവർത്തിക്കുന്ന ഒരു സുരക്ഷിത Web App / PWA ആയി മാറ്റുക. നൽകിയിരിക്കുന്ന Backend, Frontend ZIP-കൾ source reference ആയി ഉപയോഗിക്കുക. ഇത് പുതിയതായി ശൂന്യത്തിൽ നിന്ന് നിർമ്മിക്കരുത്; നിലവിലുള്ള UI, diary, learning, habits, goals, family area, reports, profile തുടങ്ങിയവ അനാവശ്യമായി നീക്കം ചെയ്യുകയോ redesign ചെയ്യുകയോ അരുത്.

## School Revision – ഉപയോക്താവിന് കാണേണ്ട ഏറ്റവും ലളിതമായ workflow
ഉപയോക്താവ് നൽകേണ്ടത്:
1. Subject / Textbook – നിലവിലുള്ള uploaded textbook പട്ടികയിൽ നിന്ന് തിരഞ്ഞെടുക്കുക.
2. Printed page range – ഉദാ. 10-20.
3. Question count – 10 അല്ലെങ്കിൽ 20.
4. Generate.

Language ഇപ്പോൾ English default ആക്കുക. അധിക chapter, page, difficulty, language തുടങ്ങിയ നിർബന്ധിത ഫീൽഡുകൾ ചേർക്കരുത്.

## AI പെരുമാറ്റം
- തിരഞ്ഞെടുത്ത subject-ന്റെ യഥാർത്ഥ PDF മാത്രം ഉപയോഗിക്കുക.
- PDF viewer page index അല്ല; പുസ്തകത്തിൽ അച്ചടിച്ച page number 10-20 തിരിച്ചറിയാൻ ശ്രമിക്കുക.
- തിരഞ്ഞെടുത്ത പേജുകൾക്ക് പുറത്തുള്ള വിവരങ്ങൾ ഉപയോഗിക്കരുത്.
- കൃത്യമായി 10 അല്ലെങ്കിൽ 20 ചോദ്യങ്ങൾ സൃഷ്ടിക്കുക.
- MCQ, True/False, Short Answer മിശ്രിതമാക്കുക.
- ഓരോ ചോദ്യത്തിനും answer, explanation, chapter/lesson heading, printed page source note നൽകുക.
- ആവശ്യപ്പെട്ട printed pages കണ്ടെത്താൻ കഴിയുന്നില്ലെങ്കിൽ തെറ്റായ ചോദ്യങ്ങൾ ഉണ്ടാക്കാതെ വ്യക്തമായ error കാണിക്കുക.

## API ചെലവ് നിയന്ത്രണം
- ആദ്യമായി ഒരു subject + page range + count സംയോജനത്തിന് AI generation മാത്രം നടത്തുക.
- അതേ subject, അതേ page range, അതേ count വീണ്ടും ചോദിച്ചാൽ Saved Question Bank-ൽ നിന്നുള്ള പേപ്പർ നൽകുക. OpenAI API വീണ്ടും വിളിക്കരുത്.
- പുതിയ count (10/20) അല്ലെങ്കിൽ പുതിയ page range ആണെങ്കിൽ മാത്രമേ പുതിയ generation വേണമോ എന്ന് പരിശോധിക്കാവൂ.
- Quiz attempt / answer checking API call ചെയ്യരുത്. ചോദ്യങ്ങളുടെ answer key ഉപയോഗിച്ച് backend-ൽ local deterministic grading നടത്തുക.
- UI-യിൽ Saved paper / Newly generated എന്ന സ്റ്റാറ്റസ് കാണിക്കുക.
- API key ഒരിക്കലും Frontend-ൽ ഇടരുത്. Cloud secret/environment variable-ൽ മാത്രം സൂക്ഷിക്കുക.
- API ഉപയോഗം നിയന്ത്രിക്കാൻ rate limit, request timeout, duplicate simultaneous request protection, clear error messages എന്നിവ ചേർക്കുക.

## Cloud infrastructure
- Frontend, Backend ഒരേ domain-ൽ serve ചെയ്യുന്നതാണ് മുൻഗണന; അപ്പോൾ relative `/api/...` URLs ഉപയോഗിക്കുക.
- Backend Node.js 20+ / Express.
- Persistent disk/volume നിർബന്ധമാണ്. `DATA_DIR` ഒരു സ്ഥിരമായ persistent volume-ലേക്ക് point ചെയ്യണം.
- `DATA_DIR`-ൽ `book-index.json`, `books/` PDF-കൾ, `saved-question-bank.json` എന്നിവ നിലനിർത്തണം.
- Ephemeral container filesystem-ൽ മാത്രം PDF-കളും question bank-ഉം സൂക്ഷിക്കരുത്.
- Restart/redeploy ചെയ്താലും PDFs, book index, generated question papers നിലനിൽക്കണം.
- HTTPS, secure headers, request size limits, upload validation, authentication/parent controls എന്നിവ production deployment-ൽ ക്രമീകരിക്കുക.

## നിലവിലുള്ള പുസ്തകങ്ങളുടെ migration – വളരെ പ്രധാനമാണ്
നിലവിലുള്ള Backend-ൽ പുസ്തകങ്ങൾ ഇതിനകം അപ്‌ലോഡ് ചെയ്തിട്ടുണ്ട്. അവ നഷ്ടപ്പെടുത്തരുത്; വീണ്ടും upload നിർബന്ധമാക്കരുത്.
- നിലവിലെ Backend-ൽ നിന്ന് യഥാർത്ഥ `book-index.json`യും ഓരോ പുസ്തകത്തിന്റെയും യഥാർത്ഥ PDF bytes-ഉം export ചെയ്ത് Cloud persistent volume-ലേക്ക് migrate ചെയ്യുക.
- പഴയ index-ലുള്ള OpenAI file IDs മാത്രം ആശ്രയിക്കരുത്. PDF files cloud storage-ൽ തന്നെ നിലനിർത്തണം.
- പഴയ `storagePath`-കൾ cloud volume-ൽ ശരിയായി map ചെയ്യുക.
- Duplicate book entries തിരിച്ചറിയുക; എന്നാൽ യഥാർത്ഥ source files ഇല്ലാതാക്കരുത്.
- Migration കഴിഞ്ഞ് `/api/books` എല്ലാ നിലവിലുള്ള പുസ്തകങ്ങളും കാണിക്കുന്നുവെന്ന് പരിശോധിക്കുക.
- പഴയ source environment-ൽ നിന്ന് `book-index.json` അല്ലെങ്കിൽ PDF files ലഭ്യമല്ലെങ്കിൽ, deploy ചെയ്യുന്നതിന് മുമ്പ് അവ ആവശ്യപ്പെടുക. പുസ്തകങ്ങൾ migrate ചെയ്തുവെന്ന് കള്ളമായി അവകാശപ്പെടരുത്.

## നൽകിയിരിക്കുന്ന package-ുകളുടെ ഘടന
- Backend ZIP: `server.mjs`, `package.json`, `Dockerfile`, `.env.example`.
- Frontend ZIP: `index.html` – നിലവിലുള്ള NUMA UK app UI-യുടെ cloud relative API URL ഉപയോഗിക്കുന്ന പതിപ്പ്.
- Backend `public/` ഫോൾഡറിലേക്ക് Frontend `index.html` copy ചെയ്താൽ same-origin deployment ചെയ്യാം.

## Environment variables
- `OPENAI_API_KEY` – Cloud secret manager-ൽ മാത്രം.
- `OPENAI_MODEL` – OpenAI API account-ൽ ലഭ്യവും പിന്തുണയ്ക്കുന്നതുമായ model.
- `DATA_DIR` – persistent disk path.
- `PORT` – hosting platform നൽകുന്ന port.
- `MAX_PDF_MB` – PDF upload limit.

## Acceptance tests
1. Cloud app തുറക്കുന്നു; നിലവിലുള്ള UI നഷ്ടപ്പെട്ടിട്ടില്ല.
2. `/api/health` OK നൽകുന്നു.
3. `/api/books` നിലവിലുള്ള migrated textbook-കൾ എല്ലാം നൽകുന്നു.
4. Subject തിരഞ്ഞെടുക്കുക + page 10-20 + 10 questions → കൃത്യമായി 10 ചോദ്യങ്ങൾ.
5. അതേ request വീണ്ടും → `cached: true`; OpenAI call ഇല്ല.
6. അതേ subject/page range + 20 questions → കൃത്യമായി 20 ചോദ്യങ്ങൾ; ആദ്യത്തെ 10 ചോദ്യങ്ങളുമായി cache key കലരരുത്.
7. Quiz answer submit → local grading; OpenAI API call ഇല്ല.
8. Server restart/redeploy → പുസ്തകങ്ങളും saved questions-ഉം നിലനിൽക്കണം.
9. തെറ്റായ/കണ്ടെത്താനാകാത്ത page range → വ്യക്തമായ error; AI content കെട്ടിച്ചമയ്ക്കരുത്.
10. API key browser source, frontend bundle, logs എന്നിവയിൽ പ്രത്യക്ഷപ്പെടരുത്.

## Cloud builder-നുള്ള നിർദ്ദേശം
ആദ്യം ZIP-കളിലെ source inspect ചെയ്യുക. നിലവിലുള്ള UI-യിൽ ആവശ്യമായ ഏറ്റവും ചെറിയ മാറ്റങ്ങൾ മാത്രം വരുത്തുക. നിലവിലുള്ള PDF-കളും book-index-ഉം നഷ്ടപ്പെടുത്താതെ migration plan നടപ്പിലാക്കുക. Deploy ചെയ്യുന്നതിന് മുമ്പ് backup ഉണ്ടാക്കുക. Build/deploy முடിഞ്ഞുവെന്ന് പറയുന്നതற்கு முன் အထက် acceptance tests-ஐ run செய்து test results கொடுக்கவும்.

## Нэмэлт ил тод хязгаарлалт / Implementation note
Энэ package нь одоогийн кодоос Cloud-д зориулж бэлтгэсэн source starter юм. Хэрэглэгчийн бүх PDF файлууд болон жинхэнэ `book-index.json` ZIP-д ороогүй; тэдгээрийг одоогийн серверээс migrate хийх шаардлагатай. `.env` эсвэл OpenAI API key багцад ороогүй.
