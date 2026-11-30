@echo off
title Torre Sierra Mar - servidor local
echo Abriendo la pagina en el navegador...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0servidor.ps1"
pause
