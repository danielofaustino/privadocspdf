@echo off
title OCR PDF Portatil
cd /d "%~dp0"
rem Executa o servidor local sem alterar politicas do sistema (vale so para este processo)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0servidor.ps1"
if errorlevel 1 pause
