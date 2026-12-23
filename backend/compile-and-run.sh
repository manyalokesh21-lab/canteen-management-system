#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
mkdir -p out

echo "Compiling Trayline Java backend..."
javac -d out $(find src -name '*.java')

echo "Starting server on http://localhost:${PORT:-8080} ..."
exec java -cp out canteen.Main
