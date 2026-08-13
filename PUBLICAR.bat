@echo off
chcp 65001 >nul
title Publicar sitio - Grupo Sobrenatural
cd /d "%~dp0"

echo ============================================================
echo   PUBLICANDO SITIO - GRUPO SOBRENATURAL
echo ============================================================
echo.
echo [1/2] Compilando el sitio (npm run build)...
echo.
call npm run build
if errorlevel 1 (
  echo.
  echo *** ERROR al compilar. Revisa el mensaje de arriba. ***
  echo.
  pause
  exit /b 1
)

echo.
echo [2/2] Publicando en Firebase Hosting...
echo.
call npx firebase deploy --only hosting
if errorlevel 1 (
  echo.
  echo *** ERROR al publicar. Si dice que no has iniciado sesion,
  echo     ejecuta una vez:  npx firebase login
  echo.
  pause
  exit /b 1
)

echo.
echo ============================================================
echo   LISTO. El sitio quedo actualizado.
echo   Abre https://gruposobrenatural-1210.web.app y prueba
echo   con Ctrl + Shift + R (recarga forzada).
echo ============================================================
echo.
pause
