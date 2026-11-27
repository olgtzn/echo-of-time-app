@echo off
cd /d "%~dp0"
echo Echo Of Time App baslatiliyor...
start "" "http://localhost:5173"
npx vite --port 5173 --host
