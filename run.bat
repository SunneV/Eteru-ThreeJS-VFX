@echo off
setlocal EnableExtensions
set "SCRIPT_DIR=%~dp0"
set "WEB_ONLY=0"
if /I "%~1"=="--web" set "WEB_ONLY=1"

pushd "%SCRIPT_DIR%" || exit /b 1
where npm.cmd >nul 2>&1
if errorlevel 1 (
    echo This source checkout needs Node.js 20+ and npm. The Windows portable ZIP runs without installation.
    goto :fail
)
if not exist "node_modules\.bin\esbuild.cmd" goto :install
if not exist "node_modules\ts-blank-space\package.json" goto :install
call npm.cmd run compile || goto :fail
goto :ready
:install
call npm.cmd ci || goto :fail
:ready

if "%WEB_ONLY%"=="0" if exist "%SCRIPT_DIR%..\..\pyproject.toml" (
    set "PATH=%USERPROFILE%\.local\bin;%USERPROFILE%\.cargo\bin;%PATH%"
    where uv >nul 2>&1
    if not errorlevel 1 (
        cd /d "%SCRIPT_DIR%..\.." || exit /b 1
        uv run --no-sync --package eteru-launcher eteru-launcher --threejs vfx %*
        if errorlevel 1 uv run --locked --package eteru-launcher eteru-launcher --threejs vfx %*
        if not errorlevel 1 goto :done
    )
)

node "%SCRIPT_DIR%scripts\serve.mjs" --open
if errorlevel 1 goto :fail
:done
popd
exit /b 0
:fail
popd
if not defined NO_OPEN pause
exit /b 1
