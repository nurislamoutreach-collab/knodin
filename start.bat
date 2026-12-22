@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not defined HOST set HOST=0.0.0.0
if not defined PORT set PORT=3040
echo Запуск портала «Рейтинг ВНЖ» на %HOST%:%PORT% ...
echo Сервер доступен также по IP компьютера в локальной сети (см. вывод ниже).
start "" "http://localhost:%PORT%/"
node server.js
pause
