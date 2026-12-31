# Auri

A Malayalam daily-life and confidence app for a young teen, packed as an Android app.

- `www/` is the whole app: `index.html` and `know.js`. Edit these.
- `android/` shows that page in a WebView. It has no permissions, not even internet.
- `.github/workflows/auri.yml` adds the fonts, builds the APK and tries it on an emulator.

Every push to the `auri` branch makes a new APK, under Actions, in the run's artifacts (`auri-apk`).
The older NUMA UK app is on `main` and is not affected.
