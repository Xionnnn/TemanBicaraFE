@echo off
setlocal

if not defined ANDROID_HOME if exist "C:\Android\Sdk\platform-tools\adb.exe" set "ANDROID_HOME=C:\Android\Sdk"
if not defined ANDROID_HOME set "ANDROID_HOME=%USERPROFILE%\AppData\Local\Android\Sdk"
set "ADB_EXE=%ANDROID_HOME%\platform-tools\adb.exe"
set "PATH=%ANDROID_HOME%\platform-tools;%PATH%"

if not exist "%ADB_EXE%" (
    echo ERROR: adb.exe was not found. Set ANDROID_HOME to your Android SDK folder.
    goto failed
)

echo Using Android SDK: %ANDROID_HOME%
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
echo Starting Expo with IPv4 preferred...
pushd "%~dp0.."
if errorlevel 1 goto failed
set "NODE_OPTIONS=%NODE_OPTIONS% --dns-result-order=ipv4first"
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
