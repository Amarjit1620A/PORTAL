@echo off
setlocal enabledelayedexpansion

:: Switch to current script folder
cd /d "%~dp0"

title GLOBAL IALSD Portal

echo ======================================================================
echo               GLOBAL IALSD - ADMIN ^& TEACHER PORTAL
echo ======================================================================
echo.

:: 1. Verify Node.js installation
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js is not found on your system PATH!
    echo Please install Node.js from https://nodejs.org/ to run this portal.
    echo.
    pause
    exit /b 1
)

:: 2. Check if node_modules folder exists
if not exist "node_modules\" (
    echo [INFO] First time setup detected: installing dependencies...
    call npm install
    if %ERRORLEVEL% neq 0 (
        echo [ERROR] Failed to install npm dependencies.
        pause
        exit /b 1
    )
)

:: 3. Check if server is already running on port 5173
netstat -ano | findstr :5173 | findstr LISTENING >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo [OK] Vite development server is already running on port 5173.
) else (
    echo [INFO] Starting Vite development server...
    start "GLOBAL IALSD Server (Port 5173)" cmd /c "npm run dev -- --host --port 5173"
    :: Give the Vite dev server a moment to initialize
    ping 127.0.0.1 -n 3 >nul
)

:: 4. Launch browser or standalone app window
echo [INFO] Launching GLOBAL IALSD Portal...

set "EDGE_X86=C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
set "EDGE_X64=C:\Program Files\Microsoft\Edge\Application\msedge.exe"

if exist "%EDGE_X86%" (
    start "" "%EDGE_X86%" --app="http://localhost:5173/"
) else if exist "%EDGE_X64%" (
    start "" "%EDGE_X64%" --app="http://localhost:5173/"
) else (
    start "" "http://localhost:5173/"
)

echo.
echo ======================================================================
echo   [SUCCESS] GLOBAL IALSD Portal is active at: http://localhost:5173/
for /f "delims=" %%I in ('powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -ne '127.0.0.1' -and $_.PrefixOrigin -ne 'WellKnown' -and $_.InterfaceAlias -notmatch 'vEthernet|WSL|Loopback|VirtualBox|VMware' } | Select-Object -First 1 -ExpandProperty IPAddress)"') do (
    echo   [MOBILE / SAME WI-FI URL] http://%%I:5173/
)
echo   - Use http:// ^(not https://^) on mobile devices on the same Wi-Fi.
echo ======================================================================
echo.

ping 127.0.0.1 -n 3 >nul
exit /b 0
