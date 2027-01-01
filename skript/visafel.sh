#!/bin/bash
# Skriver ut vad sidan visade när ett prov i webbläsaren misslyckades. Körs på GitHub efter ett rött prov.
find . -path ./node_modules -prune -o -name error-context.md -print | head -12 | while read -r f; do echo "===== $f"; head -c 7000 "$f"; echo; done
