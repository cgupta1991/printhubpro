@echo off
title Print Hub Pro Launcher
echo ========================================================
echo   Print Hub Pro - Local Development Environment
echo ========================================================
echo.
echo Starting Backend API (:4000) and Web App (:5180)...
echo.
start "Print Hub Pro - Backend API" cmd /k "npm --workspace=backend run dev"
timeout /t 2 >nul
start "Print Hub Pro - Web Dashboard" cmd /k "npm --workspace=apps/web run dev"
echo Servers started in separate windows!
echo Open http://localhost:5180 in your browser.
pause
