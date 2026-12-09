@echo off
setlocal

if not defined ANDROID_HOME if exist "C:\Android\Sdk\platform-tools\adb.exe" set "ANDROID_HOME=C:\Android\Sdk"
if not defined ANDROID_HOME set "ANDROID_HOME=%USERPROFILE%\AppData\Local\Android\Sdk"
set "ADB_EXE=%ANDROID_HOME%\platform-tools\adb.exe"

if not defined JAVA_HOME if exist "%LOCALAPPDATA%\Programs\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=%LOCALAPPDATA%\Programs\Android Studio\jbr"
if not defined JAVA_HOME if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=%ProgramFiles%\Android\Android Studio\jbr"
if defined JAVA_HOME set "PATH=%JAVA_HOME%\bin;%PATH%"
set "PATH=%ANDROID_HOME%\platform-tools;%PATH%"

if not exist "%ADB_EXE%" (
    echo ERROR: adb.exe was not found. Set ANDROID_HOME to your Android SDK folder.
    goto failed
)

echo Checking the USB-connected Android phone...
"%ADB_EXE%" -d get-state
if errorlevel 1 goto failed

set "DEVICE_ID="
for /f "delims=" %%D in ('call "%ADB_EXE%" -d get-serialno') do set "DEVICE_ID=%%D"
if not defined DEVICE_ID goto failed
if "%DEVICE_ID%"=="unknown" goto failed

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
pushd "%~dp0.."
if errorlevel 1 goto failed
set "NODE_OPTIONS=%NODE_OPTIONS% --dns-result-order=ipv4first"
set "REACT_NATIVE_PACKAGER_HOSTNAME=127.0.0.1"

echo Preparing the bundled offline TTS voice...
call npm run tts:prepare
if errorlevel 1 goto prepare_failed

echo Updating the generated Android configuration...
call npx expo prebuild --platform android --no-install
if errorlevel 1 goto prebuild_failed

echo Building and launching TemanBicara on USB device %DEVICE_ID%...
call npx expo run:android --device "%DEVICE_ID%" --port 8081
set "EXPO_EXIT_CODE=%ERRORLEVEL%"
popd
if not "%EXPO_EXIT_CODE%"=="0" echo Android build or launch failed. Check the error above.
pause
exit /b %EXPO_EXIT_CODE%

:prebuild_failed
popd
echo.
echo Android configuration failed. Check the Expo prebuild error above.
pause
exit /b 1

:prepare_failed
popd
echo.
echo TTS preparation failed. Check the error above and run npm run tts:prepare again.
pause
exit /b 1

:failed
echo.
echo USB setup failed. Check the error above, connect one phone,
echo enable USB debugging, and accept the authorization prompt.
pause
exit /b 1
