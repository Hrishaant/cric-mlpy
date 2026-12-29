@echo off
setlocal
cd /d "%~dp0"
echo Cricket 07 - friends server
echo This sets up a Cloudflare Worker using your own account.
echo No paid add-ons are requested. Use the Free plan.
where node.exe >nul 2>nul || goto neednode
node -e "if(Number(process.versions.node.split('.')[0])<24) process.exit(1)" || goto neednode
if exist node_modules\wrangler\bin\wrangler.js goto setup
echo Installing Cloudflare Wrangler and the WebSocket test client...
call npm.cmd ci --no-audit --no-fund
if errorlevel 1 goto done
:setup
node setup.mjs
if errorlevel 1 goto done
if exist "Play Cricket 07.url" start "" "Play Cricket 07.url"
goto done
:neednode
echo Install Node.js 24 LTS or newer from https://nodejs.org/ and run Start.cmd again.
:done
pause
