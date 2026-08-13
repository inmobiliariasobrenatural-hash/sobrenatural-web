@echo off
chcp 65001 >nul
title Subir sitio a Hostinger - Grupo Sobrenatural
cd /d "%~dp0"

echo ============================================================
echo   SUBIENDO SITIO A HOSTINGER - GRUPO SOBRENATURAL
echo ============================================================
echo.

REM --- Verifica que exista la configuracion FTP ---
if not exist "hostinger-ftp.json" (
  echo *** FALTA configurar tus datos de FTP. ***
  echo.
  echo   1. Copia el archivo  hostinger-ftp.example.json
  echo   2. Renombralo a      hostinger-ftp.json
  echo   3. Pon tu host, usuario y contrasena de FTP de Hostinger
  echo      En Hostinger: Archivos ^> Cuentas FTP
  echo.
  pause
  exit /b 1
)

REM --- Instala basic-ftp la primera vez si hace falta ---
if not exist "node_modules\basic-ftp" (
  echo [0/2] Instalando dependencia de subida (solo la primera vez)...
  echo.
  call npm install
  if errorlevel 1 (
    echo.
    echo *** ERROR instalando dependencias. ***
    echo.
    pause
    exit /b 1
  )
)

echo [1/2] Compilando el sitio actual (npm run build)...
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
echo [2/2] Subiendo por FTP a Hostinger...
echo.
call npm run deploy:hostinger
if errorlevel 1 (
  echo.
  echo *** ERROR al subir. Revisa hostinger-ftp.json (host/usuario/clave). ***
  echo.
  pause
  exit /b 1
)

echo.
echo ============================================================
echo   LISTO. El sitio quedo actualizado en Hostinger.
echo   Abre tu URL de Hostinger y recarga con Ctrl + Shift + R.
echo ============================================================
echo.
pause
