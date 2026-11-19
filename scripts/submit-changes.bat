@echo off
setlocal enabledelayedexpansion

echo ===============================================================================
echo                KAUSHALYA TEAM CONTRIBUTION ASSISTANT
echo         Target Repository: https://github.com/omkar-103/kaushalya
echo ===============================================================================
echo.

:: 1. Verify Git Installation
where git >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Git is not installed or not in your PATH. Please install Git first.
    pause
    exit /b 1
)

:: 2. Ensure Remote URL is strictly omkar-103/kaushalya
for /f "tokens=*" %%i in ('git remote get-url origin 2^>nul') do set REMOTE_URL=%%i
echo Target Remote: %REMOTE_URL%

echo %REMOTE_URL% | findstr /i "omkar-103/kaushalya" >nul
if %ERRORLEVEL% neq 0 (
    echo [FIXING REMOTE] Resetting remote to official repository...
    git remote set-url origin https://github.com/omkar-103/kaushalya.git
    echo [OK] Remote locked to: https://github.com/omkar-103/kaushalya.git
)

:: 3. Configure githooks
git config core.hooksPath .githooks >nul 2>&1

:: 4. Check for modified / untracked files
git status --porcelain > "%TEMP%\kaushalya_status.txt"
set /p STATUS=<"%TEMP%\kaushalya_status.txt"
if "%STATUS%"=="" (
    echo [INFO] No modified or new files detected in this folder.
    echo Make some code changes first, then run this script again.
    del "%TEMP%\kaushalya_status.txt" >nul 2>&1
    pause
    exit /b 0
)
del "%TEMP%\kaushalya_status.txt" >nul 2>&1

echo.
echo Changes detected:
git status -s
echo.

:: 5. Prompt for team member name and change description
set /p MEMBER_NAME="Enter your name (e.g. kedar, rahul, vaibhavi): "
if "%MEMBER_NAME%"=="" set MEMBER_NAME=%USERNAME%

:: Clean member name to safe branch slug (lowercase alphanumeric)
set "CLEAN_NAME="
for /f "tokens=1 delims= " %%a in ("%MEMBER_NAME%") do set CLEAN_NAME=%%a

set /p COMMIT_MSG="Describe what you updated (e.g. improved student pass UI): "
if "%COMMIT_MSG%"=="" set COMMIT_MSG=Team contribution by %MEMBER_NAME%

:: Generate unique review branch name with timestamp
for /f "tokens=2 delims==" %%I in ('wmic os get localdatetime /value') do set DT=%%I
set TIMESTAMP=%DT:~0,8%-%DT:~8,4%
set BRANCH_NAME=team/%CLEAN_NAME%-%TIMESTAMP%

echo.
echo [1/4] Creating review branch: %BRANCH_NAME%...
git checkout -b %BRANCH_NAME%

echo.
echo [2/4] Staging changes...
git add -A

echo.
echo [3/4] Committing changes...
git commit -m "%COMMIT_MSG% [contributor: %MEMBER_NAME%]"

echo.
echo [4/4] Pushing review branch to Omkar's repository...
git push -u origin %BRANCH_NAME%

if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Push failed. If GitHub asked for authentication, sign in with
    echo your GitHub credentials. Ensure you have been granted collaborator
    echo access to https://github.com/omkar-103/kaushalya.
    pause
    exit /b 1
)

echo.
echo ===============================================================================
echo                        SUBMISSION SUCCESSFUL!
echo ===============================================================================
echo Your changes are now safely pushed to Omkar's repository on branch:
echo    %BRANCH_NAME%
echo.
echo To submit for Omkar's verification:
echo Open this URL to create a Pull Request:
echo    https://github.com/omkar-103/kaushalya/pull/new/%BRANCH_NAME%
echo.
echo Omkar will review, test, and approve your changes before merging into main.
echo ===============================================================================
echo.

set /p OPEN_PR="Would you like to open the Pull Request page in your browser? (Y/N): "
if /i "%OPEN_PR%"=="Y" (
    start https://github.com/omkar-103/kaushalya/pull/new/%BRANCH_NAME%
)

pause
