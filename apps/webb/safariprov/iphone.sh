#!/bin/bash
# Öppnar sajten i Safari i en iPhone-simulator och går igenom den. Körs på en Mac: bash apps/webb/safariprov/iphone.sh
set -euo pipefail
HAR="$(cd "$(dirname "$0")" && pwd)"; ROT="$(cd "$HAR/../../.." && pwd)"; UT="$HAR/ut"; mkdir -p "$UT"
TELEFON="${TELEFON:-iPhone 17}"
# En lånad Mac börjar med att söka igenom hela disken, samtidigt som vi bygger. Det behövs inte här.
[ -z "${CI:-}" ] || sudo mdutil -a -i off > /dev/null 2>&1 || true
export KARDUA_ADRESS=http://localhost:3101
(xcrun simctl boot "$TELEFON"; xcrun simctl bootstatus "$TELEFON" -b) > /dev/null 2>&1 &
(cd "$ROT" && npm run build > "$UT/bygge.log" 2>&1) || { tail -30 "$UT/bygge.log"; exit 1; }
(cd "$HAR/.." && nohup npx next start -p 3101 > "$UT/sajten.log" 2>&1 &)
for _ in $(seq 60); do curl -sf -o /dev/null http://localhost:3101/sv && break; sleep 1; done
# Första gången en bild visas måste den göras om, och det tar lång tid på en lånad dator. Här görs det innan telefonen tittar.
node "$HAR/varm.mjs" http://localhost:3101 "$HAR"/*.yaml || true
xcrun simctl bootstatus "$TELEFON" -b > /dev/null
command -v maestro > /dev/null || { curl -fsSL "https://get.maestro.mobile.dev" | bash > /dev/null; export PATH="$PATH:$HOME/.maestro/bin"; }
# Safari är långsam allra första gången. Den starten görs här, innan provet börjar.
perl -e 'alarm 240; exec @ARGV' xcrun simctl openurl booted http://localhost:3101/sv > /dev/null 2>&1 && sleep 20 || true
fel=0
for f in kop sidor; do bash "$ROT/skript/maestro.sh" --test-output-dir "$UT/$f" --debug-output "$UT/$f" "$HAR/$f.yaml" || fel=1; done
# Rör sig filmerna? Fyra bilder med en sekund emellan, och åtta sekunder film av startsidan.
xcrun simctl openurl booted http://localhost:3101/sv; sleep 6
for i in 1 2 3 4; do xcrun simctl io booted screenshot "$UT/film-$i.png" > /dev/null 2>&1; sleep 1; done
xcrun simctl io booted recordVideo --codec=h264 --force "$UT/startsidan.mp4" & V=$!; sleep 8; kill -INT $V; wait $V || true
node "$ROT/skript/ark.mjs" "$UT" || true
exit $fel
