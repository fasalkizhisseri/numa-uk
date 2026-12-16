# മാറ്റങ്ങൾ

## v2.3 (16 Dec 2026)
- **My World ബട്ടണുകൾ ശരിയാക്കി:** Goals & Dreams, My Progress, Reports, Family View, Profile & Settings, Daily Routine, Habits എന്നിവ ക്ലിക്ക് ചെയ്യുമ്പോൾ ഒന്നും സംഭവിച്ചിരുന്നില്ല (യഥാർത്ഥ ആപ്പിൽ തന്നെയുണ്ടായിരുന്ന bug). ഇപ്പോൾ എല്ലാം തുറക്കും.
- **Learning Worlds:** 12 ലോകങ്ങളിലായി 113 പാഠങ്ങൾ (ഇംഗ്ലീഷും മലയാളവും) — 8 പുതിയ കഥകൾ, Daily Knowledge, Daily Challenge, Creative, Smart Life, Money Smart തുടങ്ങിയവ. Previous / Next, "I read this" (+1 ⭐), വായിച്ചുകേൾപ്പിക്കൽ.
- **Quiz:** 28 ചോദ്യങ്ങൾ, ഒരു റൗണ്ടിൽ 8.
- **Offline practice papers (School):** PDF ഇല്ലാതെ, internet ഇല്ലാതെ, സൗജന്യം — Maths (ഓരോ തവണയും പുതിയ ചോദ്യങ്ങൾ), English, Science, Social Science. 10/20 ചോദ്യങ്ങൾ, ഫോണിൽ തന്നെ മാർക്ക്.
- Games: Word Scramble വിട്ടുപോകുമ്പോൾ ഉണ്ടായിരുന്ന error, Games World-ലെ Back ബട്ടൺ ശരിയാക്കി.
- `tools/install-on-phone.bat`: Downloads-ലെ പുതിയ APK ഒറ്റ double-click-ൽ ഫോണിൽ install ചെയ്യും.
- Click-audit test: ആപ്പിലെ 37 സ്ക്രീനുകളിലെ എല്ലാ ബട്ടണുകളും സ്വയം ക്ലിക്ക് ചെയ്ത് പരിശോധിക്കുന്നു (`backend/test/audit.e2e.mjs`).

## v2.2
- Android: "NUMA UK" dialogs, ഫോണിന്റെ text-to-speech.

## v2.1
- PC-യിൽ papers ഉണ്ടാക്കി ഫോണിലേക്ക് (Save / Add papers from a file), `start-windows.bat`, `add-pdfs.mjs`, android.yml v4.
