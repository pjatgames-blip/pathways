@echo off
cd /d "%~dp0"
echo Starting Podar Pathways (Pure PHP + React)...
"C:\xampp\php\php.exe" -S 0.0.0.0:8000 -t public public/router.php
pause
