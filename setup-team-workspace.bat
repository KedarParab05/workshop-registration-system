@echo off
setlocal enabledelayedexpansion

echo ===============================================================================
echo              KAUSHALYA TEAM WORKSPACE INITIALIZER
echo ===============================================================================
echo.

:: 1. Verify Git
where git >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Git is not installed or not found in PATH.
    echo Please install Git from https://git-scm.com/ and rerun this script.
    pause
    exit /b 1
)

:: 2. Initialize or lock Git Remote
if not exist ".git" (
    echo [1/4] Initializing local Git repository...
    git init
    git remote add origin https://github.com/omkar-103/kaushalya.git
) else (
    echo [1/4] Locking Git remote to official repository...
    git remote set-url origin https://github.com/omkar-103/kaushalya.git
)

:: Remove any other remotes to prevent accidental pushes elsewhere
for /f "tokens=1" %%r in ('git remote') do (
    if not "%%r"=="origin" (
        echo Removing unauthorized remote: %%r...
        git remote remove %%r
    )
)

echo [OK] Remote locked to: https://github.com/omkar-103/kaushalya.git

:: 3. Activate Security Hooks
echo.
echo [2/4] Activating push security guard (.githooks)...
git config core.hooksPath .githooks
echo [OK] Push security guard enabled.

:: 4. Verify Node.js
echo.
echo [3/4] Checking Node.js environment...
where node >nul 2>&1
if %ERRORLEVEL% equ 0 (
    for /f "tokens=*" %%v in ('node -v') do echo [OK] Node.js version: %%v
) else (
    echo [WARNING] Node.js not found. Please install Node.js (v18+) to run the frontend.
)

:: 5. Ready notification
echo.
echo ===============================================================================
echo                    WORKSPACE SUCCESSFULLY CONFIGURED!
echo ===============================================================================
echo.
echo Security & Collaboration Rules:
echo   1. All contributions are locked to Omkar's repository:
echo      https://github.com/omkar-103/kaushalya.git
echo   2. Pushing to other repositories is blocked by security hooks.
echo   3. Direct push to 'main' is protected; all updates go through review branches.
echo.
echo How to Work:
echo   • Run frontend:   npm run dev  (available on http://localhost:3000)
echo   • Submit updates: Double-click 'scripts\submit-changes.bat'
echo                     This creates a review branch and generates a Pull Request
echo                     for Omkar to inspect and merge!
echo ===============================================================================
echo.
pause
