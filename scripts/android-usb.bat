@echo off
setlocal

set "ADB_EXE="
if defined ANDROID_HOME if exist "%ANDROID_HOME%\platform-tools\adb.exe" set "ADB_EXE=%ANDROID_HOME%\platform-tools\adb.exe"
if not defined ADB_EXE if defined ANDROID_SDK_ROOT if exist "%ANDROID_SDK_ROOT%\platform-tools\adb.exe" set "ADB_EXE=%ANDROID_SDK_ROOT%\platform-tools\adb.exe"
if not defined ADB_EXE for /f "delims=" %%A in ('where adb.exe 2^>nul') do if not defined ADB_EXE set "ADB_EXE=%%A"
if not defined ADB_EXE if exist "%USERPROFILE%\AppData\Local\Android\Sdk\platform-tools\adb.exe" set "ADB_EXE=%USERPROFILE%\AppData\Local\Android\Sdk\platform-tools\adb.exe"
if not defined ADB_EXE if exist "C:\Android\platform-tools\adb.exe" set "ADB_EXE=C:\Android\platform-tools\adb.exe"

if not defined ADB_EXE (
    echo ERROR: adb.exe was not found. Set ANDROID_HOME or add platform-tools to PATH.
    goto failed
)

echo Checking the USB-connected Android phone...
"%ADB_EXE%" -d get-state
if errorlevel 1 goto failed

echo Forwarding Metro port 8081...
"%ADB_EXE%" -d reverse tcp:8081 tcp:8081
if errorlevel 1 goto failed

echo Forwarding API port 5210...
"%ADB_EXE%" -d reverse tcp:5210 tcp:5210
if errorlevel 1 goto failed

echo.
"%ADB_EXE%" -d reverse --list
if errorlevel 1 goto failed

echo.
echo USB forwarding is ready. Start your API separately.
echo The app will use http://127.0.0.1:5210 for this USB session.
echo Starting Expo with IPv4 preferred...
pushd "%~dp0.."
if errorlevel 1 goto failed
set "NODE_OPTIONS=%NODE_OPTIONS% --dns-result-order=ipv4first"
set "EXPO_PUBLIC_API_URL=http://127.0.0.1:5210"
call npx expo start --go --localhost --port 8081 --clear
set "EXPO_EXIT_CODE=%ERRORLEVEL%"
popd
pause
exit /b %EXPO_EXIT_CODE%

:failed
echo.
echo USB setup failed. Check the error above, connect one phone,
echo enable USB debugging, and accept the authorization prompt.
pause
exit /b 1
