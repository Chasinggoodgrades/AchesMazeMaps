@echo off
rem Sends the maps and zips that GitHub doesn't have yet.
dotnet run --project "%~dp0Tool" -- upload
pause
