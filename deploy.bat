@echo off
setlocal EnableExtensions
cd /d "%~dp0" || exit /b 1
if not exist ".vfx-workspace\docker.json" (
    echo Docker host profile missing. See docs\docker.md.
    exit /b 1
)
if not exist "node_modules\.bin\esbuild.cmd" (
    call npm.cmd ci || exit /b 1
)
call npm.cmd run docker:deploy -- %*
if errorlevel 1 (
    echo Deployment failed. Read the log above.
    pause
    exit /b 1
)
exit /b 0
