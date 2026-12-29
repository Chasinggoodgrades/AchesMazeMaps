@echo off
rem Drag maps, or folders with maps in them, onto this file to put them on the site.
dotnet run --project "%~dp0Tool" -- add %*
pause
