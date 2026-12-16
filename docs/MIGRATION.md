# നിലവിലുള്ള textbooks-ന്റെ migration

പഴയ backend-ൽ ഇതിനകം upload ചെയ്ത പുസ്തകങ്ങൾ **വീണ്ടും upload ചെയ്യാതെ** cloud-ലേക്ക് മാറ്റാനുള്ള വഴി. ഒന്നും delete ചെയ്യില്ല.

## 1. പഴയ server-ൽ നിന്ന് export

പഴയ backend പ്രവർത്തിക്കുന്ന കമ്പ്യൂട്ടറിൽ, അതിന്റെ data folder (സാധാരണ `backend/data/`) മുഴുവനായി ZIP ചെയ്യുക. അതിൽ ഇവ വേണം:
```
data/book-index.json
data/books/*.pdf
data/saved-question-bank.json   (ഉണ്ടെങ്കിൽ)
```
`book-index.json`-ലെ `storagePath` വേറെ folder കാണിക്കുന്നുണ്ടെങ്കിൽ (ഉദാ. `C:\Users\...\file-abc.pdf`), ആ PDF-കളും ശേഖരിക്കുക. Script Windows path-കളും മനസ്സിലാക്കും – file name മാത്രം നോക്കി കണ്ടെത്തും.

## 2. ആദ്യം dry run (ഒന്നും എഴുതില്ല)

```bash
cd backend
node scripts/migrate-books.mjs --from /path/to/old/data --pdf-dir /path/to/extra/pdfs --to /var/data
```
ഫലം കാണിക്കും: എത്ര പുസ്തകങ്ങൾ, PDF കണ്ടെത്തിയത്, കാണാതായത്, duplicate PDF-കൾ (ഒരേ bytes), ഒരേ title ഉള്ളവ.

## 3. യഥാർത്ഥ migration

```bash
node scripts/migrate-books.mjs --from /path/to/old/data --pdf-dir /path/to/extra/pdfs --to /var/data --apply
```
- നിലവിലുള്ള target files ആദ്യം `/var/data/backups/pre-migration-<time>/`-ലേക്ക് backup ചെയ്യും
- PDF-കൾ `/var/data/books/<book-id>.pdf` ആയി copy ചെയ്യും (source-ൽ നിന്ന് ഒന്നും മാറ്റില്ല)
- `storagePath` പുതിയ സ്ഥലത്തേക്ക് മാറ്റും; പഴയ path `originalStoragePath`-ൽ സൂക്ഷിക്കും; ഓരോ PDF-ന്റെയും SHA-256 ചേർക്കും
- പഴയ OpenAI file IDs അതേ book ID ആയി നിലനിർത്തും – അതിനാൽ പഴയ saved papers അതേ key-ൽ പ്രവർത്തിക്കും (`10–20` പോലെ en-dash ഉള്ള പഴയ keys-ഉം)
- Duplicate PDF → `duplicateOf` എന്ന് അടയാളപ്പെടുത്തും, **delete ചെയ്യില്ല**
- PDF കാണാതായ പുസ്തകം → പട്ടികയിൽ നിലനിർത്തും; ആ subject തിരഞ്ഞെടുത്താൽ വ്യക്തമായ error. Exit code 3.
- Report: `/var/data/migration-report.json`

Render-ൽ: files Render Shell-ലേക്ക് എത്തിക്കാൻ എളുപ്പ വഴി – ലാപ്ടോപ്പിൽ ഇതേ script `--to ./migrated` ഉപയോഗിച്ച് run ചെയ്ത്, ആ folder `tar` ചെയ്ത്, Render Shell-ൽ `curl`/`scp` വഴി `/var/data`-ലേക്ക് extract ചെയ്യുക. അല്ലെങ്കിൽ ഓരോ PDF-ഉം parent account ഉപയോഗിച്ച് upload API വഴി:
```bash
curl -X POST "https://<server>/api/books/upload?title=Basic%20Science%20Part%201&filename=sci1.pdf" \
  -H "Authorization: Bearer <parent-token>" -H "Content-Type: application/pdf" --data-binary @sci1.pdf
```
(upload ചെയ്താൽ പുതിയ ID ലഭിക്കും; പഴയ saved papers-ന്റെ key ആ പുസ്തകത്തിന് ബാധകമാകില്ല. അതിനാൽ script ആണ് മുൻഗണന.)

## 4. പരിശോധന

```bash
# parent token: POST /api/login
curl -H "Authorization: Bearer <token>" https://<server>/api/books
curl -H "Authorization: Bearer <token>" https://<server>/api/admin/books/verify   # "missing": 0 ആയിരിക്കണം
```
ആപ്പിൽ: School tab → "↻ Refresh textbooks" → എല്ലാ പുസ്തകങ്ങളും കാണണം.

ഈ മുഴുവൻ പ്രക്രിയ (dry run, Windows path, duplicate, missing PDF, പഴയ saved paper reuse, restart-ന് ശേഷം നിലനിൽപ്പ്) automated tests-ൽ പരിശോധിച്ചിട്ടുണ്ട് – `docs/TEST_REPORT.md`.
