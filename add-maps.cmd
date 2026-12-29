@echo off
rem Makes the zips and the list of maps for the site. Maps or folders dragged onto this are copied in first.
dotnet run --project "%~dp0Tool" -- add %*
pause
