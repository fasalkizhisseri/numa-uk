# Android APK / AAB build ചെയ്യുന്ന വിധം

## തിരഞ്ഞെടുത്ത രീതി – എന്തുകൊണ്ട്

നൽകിയ frontend ഒരൊറ്റ `index.html` ആപ്പാണ് (framework ഇല്ല). അതിനാൽ **native Android WebView wrapper** (Java, androidx.webkit) തിരഞ്ഞെടുത്തു:
- UI മുഴുവൻ APK-ക്കുള്ളിൽ → **internet ഇല്ലാതെയും ആപ്പ് തുറക്കും**; diary, games, saved papers offline.
- `https://appassets.androidplatform.net` എന്ന secure origin → localStorage സ്ഥിരം, HTTPS API calls.
- Capacitor-ന് npm packages + generate ചെയ്ത project വേണം; ഇവിടെ എല്ലാ Android files-ഉം നേരിട്ട് വായിക്കാവുന്നതും ചെറുതുമാണ്. ഭാവിയിൽ Capacitor-ലേക്ക് മാറ്റണമെങ്കിൽ `frontend/www` അതേപടി `webDir` ആയി ഉപയോഗിക്കാം.
- Permissions: INTERNET, VIBRATE മാത്രം. Camera/location/microphone/contacts ഇല്ല. പരസ്യങ്ങളും tracking-ഉം ഇല്ല.
- Android back button: ആപ്പിനുള്ളിലെ പേജുകളിലൂടെ പിന്നോട്ട്; Home-ൽ നിന്ന് മാത്രം പുറത്ത്.
- Edge-to-edge, keyboard, rotation, tablets, dark splash; minSdk 24 (Android 7), targetSdk 36 (Play-ക്ക് 2026 ആഗസ്റ്റ് മുതൽ നിർബന്ധം).
- Backup export / report CSV / drawing → Android "Save to" dialog. Backup import → file picker.

## A. GitHub Actions ഉപയോഗിച്ച് (ശുപാർശ – കമ്പ്യൂട്ടറിൽ ഒന്നും install ചെയ്യേണ്ട)

1. GitHub-ൽ **private** repo ഉണ്ടാക്കി ഈ package മുഴുവൻ upload/push ചെയ്യുക (`.github` folder ഉൾപ്പെടെ).
2. Repo → Settings → Secrets and variables → Actions → **Variables** → `NUMA_API_BASE` = നിങ്ങളുടെ server (`https://numa-uk.onrender.com`).
3. Actions tab → "NUMA UK – test backend, build APK & AAB…" → **Run workflow**.
4. ഏകദേശം 10–15 മിനിറ്റിന് ശേഷം run-ന്റെ താഴെ **Artifacts**:
   - `numa-uk-android-N` → `app-debug.apk` (ഉടനെ ഫോണിൽ install ചെയ്യാം), signing key ഉണ്ടെങ്കിൽ `app-release.apk`, `app-release.aab`
   - `install-test-N` → emulator-ൽ install ചെയ്ത് തുറന്നതിന്റെ screenshot + log
5. Job പരാജയപ്പെട്ടാൽ ആ log എനിക്ക് അയച്ചുതരിക.

### Release signing key (ഒരിക്കൽ മാത്രം)

Java ഉള്ള ഏത് കമ്പ്യൂട്ടറിലും:
```bash
keytool -genkeypair -v -keystore numa-upload.jks -alias numa -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 numa-upload.jks > numa-upload.b64      # Windows: certutil -encode numa-upload.jks numa-upload.b64
```
GitHub → Settings → Secrets → Actions → **Secrets**:
`NUMA_KEYSTORE_BASE64` (b64 file-ന്റെ ഉള്ളടക്കം), `NUMA_KEYSTORE_PASSWORD`, `NUMA_KEY_ALIAS` (= `numa`), `NUMA_KEY_PASSWORD`.

⚠️ `numa-upload.jks`-ഉം passwords-ഉം രണ്ട് സുരക്ഷിത ഇടങ്ങളിൽ സൂക്ഷിക്കുക. git-ൽ ഇടരുത്. Play Store-ൽ "Play App Signing" ഉപയോഗിച്ചാൽ ഈ key upload key മാത്രമാകും (നഷ്ടപ്പെട്ടാൽ reset ചെയ്യാം); APK നേരിട്ട് മാത്രം വിതരണം ചെയ്യുകയാണെങ്കിൽ key നഷ്ടപ്പെട്ടാൽ പുതിയ ആപ്പായി മാത്രമേ install ചെയ്യാൻ കഴിയൂ.

## B. Android Studio ഉപയോഗിച്ച്

1. Android Studio (latest) install ചെയ്ത് `android/` folder തുറക്കുക. SDK Manager-ൽ Android 16 (API 36).
2. `android/gradle.properties`-ൽ `NUMA_API_BASE=https://...` സെറ്റ് ചെയ്യുക.
3. Run ▶ (USB debugging ഓണാക്കിയ ഫോണിൽ) അല്ലെങ്കിൽ Build → Generate Signed App Bundle / APK.
   Command line: `./gradlew assembleDebug` · `./gradlew bundleRelease` (signing env vars വേണം).

## ഫോണിൽ APK install ചെയ്യാൻ

1. APK ഫോണിലേക്ക് (WhatsApp-ൽ അല്ല – Drive/USB വഴി) എത്തിക്കുക.
2. തുറക്കുമ്പോൾ "Install unknown apps" അനുവദിക്കുക (ആ file manager/Drive-ന് മാത്രം).
3. Play Protect മുന്നറിയിപ്പ് വന്നാൽ "More details → Install anyway".
4. ആപ്പ് തുറക്കുക → My World → Cloud account → കുട്ടിയുടെ username/password.

Debug APK-യും release APK-യും വ്യത്യസ്ത ആപ്പുകളായി (`uk.numa.myworld.debug` / `uk.numa.myworld`) install ആകും; ഇവയുടെ ഡാറ്റ വേറെയാണ്. സ്ഥിര ഉപയോഗത്തിന് release APK ഉപയോഗിക്കുക; ഡാറ്റ മാറ്റാൻ Cloud backup ഉപയോഗിക്കുക.

## Play Store-ലേക്ക്

`app-release.aab` Play Console → Create app → Internal testing-ൽ upload ചെയ്യുക. കുട്ടികൾക്കുള്ള ആപ്പായതിനാൽ: Target audience & content, Data safety (diary/progress cloud backup – HTTPS, user delete ചെയ്യാവുന്നത്), Privacy policy URL, Content rating. Store icon: `docs/store/play-icon-512.png`.
