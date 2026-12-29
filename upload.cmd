@echo off
rem Sends the maps and zips that GitHub doesn't have yet. Maps that aren't out yet become the next batch.
dotnet run --project "%~dp0Tool" -- upload
pause
