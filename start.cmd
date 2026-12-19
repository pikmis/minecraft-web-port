@echo off
python "%~dp0launch.py" --replace
if errorlevel 1 pause
