@echo off
chcp 65001 >nul
title Publicar en GitHub - Grupo Sobrenatural
cd /d "%~dp0"

echo ============================================================
echo   PUBLICAR EN GITHUB - GRUPO SOBRENATURAL
echo ============================================================
echo.
echo Este script sube los cambios a GitHub.
echo GitHub compilara y publicara el sitio automaticamente
echo en: https://gruposobrenatural-1210.web.app
echo.

set /p MENSAJE="Describe el cambio (ej: nuevo inmueble, foto, etc): "
if "%MENSAJE%"=="" set MENSAJE=actualizacion

echo.
echo [1/3] Preparando cambios...
git add .
if errorlevel 1 (
  echo *** ERROR en git add ***
  pause
  exit /b 1
)

echo [2/3] Guardando cambios localmente...
git commit -m "%MENSAJE%"
if errorlevel 1 (
  echo.
  echo (No habia cambios nuevos para guardar)
)

echo [3/3] Subiendo a GitHub y publicando...
git push origin main
if errorlevel 1 (
  echo.
  echo *** ERROR al subir. Revisa tu conexion a internet. ***
  pause
  exit /b 1
)

echo.
echo ============================================================
echo   LISTO. El sitio se esta actualizando en GitHub.
echo   En ~2 minutos estara publicado en:
echo   https://gruposobrenatural-1210.web.app
echo.
echo   Puedes ver el progreso en:
echo   https://github.com/inmobiliariasobrenatural-hash/sobrenatural-web/actions
echo ============================================================
echo.
pause
