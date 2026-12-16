@echo off
REM NUMA UK - install the newest APK (downloaded from GitHub Actions) on the phone connected by USB.
REM 1) Download "numa-uk-android-NN" from GitHub Actions -> Artifacts (it goes to Downloads as a .zip)
REM 2) Connect the phone with USB debugging ON
REM 3) Double-click this file
setlocal
set ADB=C:\platform-tools\adb.exe
if not exist "%ADB%" (echo adb not found at %ADB%. Install platform-tools to C:\platform-tools first. & pause & exit /b 1)
set ZIP=
for %%D in ("%~dp0" "%USERPROFILE%\Downloads" "C:\Mac\Home\Downloads" "%USERPROFILE%\OneDrive\Downloads") do (
  if not defined ZIP for /f "delims=" %%F in ('dir /b /o-d "%%~D\numa-uk-android-*.zip" 2^>nul') do if not defined ZIP set "ZIP=%%~D\%%F"
)
if not defined ZIP (echo No numa-uk-android-*.zip found. Download it from GitHub Actions - Artifacts, or copy it into this tools folder, then run again. & pause & exit /b 1)
echo Using %ZIP%
set OUT=%TEMP%\numa-apk
if exist "%OUT%" rmdir /s /q "%OUT%"
powershell -NoProfile -Command "Expand-Archive -LiteralPath '%ZIP%' -DestinationPath '%OUT%' -Force"
set APK=
for /f "delims=" %%A in ('dir /b /s "%OUT%\*debug*.apk" 2^>nul') do if not defined APK set APK=%%A
if not defined APK (echo No debug APK inside the zip. & pause & exit /b 1)
"%ADB%" devices
echo Installing %APK% (your diary and progress on the phone are kept)...
"%ADB%" install -r "%APK%"
echo.
echo If the phone asks "Install via USB?", tap Install.
pause
