@echo off
cd /d "%~dp0"
python scripts\visor_local.py
if errorlevel 1 pause
