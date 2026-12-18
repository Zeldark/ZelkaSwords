@echo off
chcp 65001 >nul
title ZelkaSwords
cd /d "%~dp0"

echo.
echo  ===============================================
echo     ZELKASWORDS - modo fiesta local
echo  ===============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo  [!] Falta Node.js. Descargalo de https://nodejs.org ^(boton LTS^), instalalo y vuelve a abrir este archivo.
  start "" "https://nodejs.org"
  pause
  exit /b 1
)

if not exist node_modules (
  echo  Primera vez: instalando lo necesario. Hace falta internet y tarda 1 o 2 minutos...
  call npm install --no-audit --no-fund
  if errorlevel 1 goto error
)

echo.
echo  Todo listo. Se abrira el navegador con la pantalla del QR.
echo  Si Windows pregunta por el Firewall, marca "Redes privadas" y pulsa Permitir.
echo  Los moviles tienen que estar en la MISMA wifi que este PC.
echo.
echo  Para terminar la fiesta, cierra esta ventana.
echo.

set ABRIR=1
node server/index.js
if errorlevel 1 goto error
goto end

:error
echo.
echo  [!] Algo ha fallado. Haz una captura de esta ventana y mandasela a Claude.
pause
exit /b 1

:end
pause
