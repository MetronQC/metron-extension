#!/usr/bin/env bash
# Arma dist/metron-extension.zip con solo lo que necesita el navegador, y opcionalmente publica un Release.
#   scripts/empaquetar.sh            → solo arma el ZIP
#   scripts/empaquetar.sh --release  → arma el ZIP y crea el Release vX.Y.Z en GitHub (versión del manifest)
# El nombre del ZIP es fijo para que .../releases/latest/download/metron-extension.zip siempre funcione.
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION=$(python3 -c "import json;print(json.load(open('manifest.json'))['version'])")
for f in shared/*.js modules/*/*.js; do node --check "$f"; done

rm -rf dist && mkdir -p dist
zip -qr dist/metron-extension.zip manifest.json shared modules INSTALAR-CON-CLAUDE.md docs/INSTALAR-WINDOWS.md README.md
echo "dist/metron-extension.zip — versión $VERSION"
unzip -l dist/metron-extension.zip | tail -n 1

if [[ "${1:-}" == "--release" ]]; then
  git diff --quiet && git diff --cached --quiet || { echo "Hay cambios sin commit; commitea primero." >&2; exit 1; }
  gh release create "v$VERSION" dist/metron-extension.zip INSTALAR-CON-CLAUDE.md \
    --title "v$VERSION" --notes "Ver CHANGELOG.md. Para instalar: pásale INSTALAR-CON-CLAUDE.md y el ZIP a Claude, o sigue docs/INSTALAR-WINDOWS.md."
fi
