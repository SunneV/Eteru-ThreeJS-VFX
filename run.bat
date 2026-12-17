@echo off
setlocal EnableExtensions
set "SCRIPT_DIR=%~dp0"
set "WEB_ONLY=0"
if /I "%~1"=="--web" set "WEB_ONLY=1"

cd /d "%SCRIPT_DIR%" || exit /b 1
if not exist "node_modules" (
    where npm.cmd >nul 2>&1
    if not errorlevel 1 (
        call npm.cmd ci || exit /b 1
    )
)

if "%WEB_ONLY%"=="0" if exist "%SCRIPT_DIR%..\..\pyproject.toml" (
    set "PATH=%USERPROFILE%\.local\bin;%USERPROFILE%\.cargo\bin;%PATH%"
    where uv >nul 2>&1
    if not errorlevel 1 (
        cd /d "%SCRIPT_DIR%..\.." || exit /b 1
        uv run --no-sync --package eteru-launcher eteru-launcher --threejs vfx %*
        if errorlevel 1 uv run --locked --package eteru-launcher eteru-launcher --threejs vfx %*
        if not errorlevel 1 exit /b 0
    )
)

node "%SCRIPT_DIR%scripts\serve.mjs"
if errorlevel 1 pause
exit /b %errorlevel%
