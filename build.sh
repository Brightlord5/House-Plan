#!/bin/bash
# Concatenates src/ into a single self-contained index.html (three.js loads from CDN).
cd "$(dirname "$0")"
{ cat src/head.html; cat src/01_core.js src/02_site.js src/03_house.js src/04_furniture.js src/05_app.js; cat src/tail.html; } > index.html
echo "built index.html ($(wc -c < index.html) bytes)"
