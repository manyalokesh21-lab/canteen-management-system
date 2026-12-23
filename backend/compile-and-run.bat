@echo off
cd /d "%~dp0"
if not exist out mkdir out

echo Compiling Trayline Java backend...
dir /s /B src\*.java > sources.txt
javac -d out @sources.txt
del sources.txt

if errorlevel 1 (
  echo Compilation failed.
  exit /b 1
)

echo Starting server on http://localhost:8080 ...
java -cp out canteen.Main
