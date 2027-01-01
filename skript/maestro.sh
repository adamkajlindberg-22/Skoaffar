#!/bin/bash
# Kör ett Maestro-prov med tidsgräns: bash skript/maestro.sh <samma ord som efter "maestro test">
# Ibland hinner verktyget inte starta i telefonen, öppnar inte en länk eller hänger sig. Då provas det en gång till. Ett prov som faller på riktigt körs inte om.
export MAESTRO_DRIVER_STARTUP_TIMEOUT="${MAESTRO_DRIVER_STARTUP_TIMEOUT:-300000}"
LOGG="$(mktemp)"
# Strax efter ett bygge kan simulatorn behöva 20 sekunder för en enda skärmbild, och då hinner inget prov med.
# Vi väntar tills tre bilder i rad går snabbt, högst sex minuter. Android har inte det här problemet.
if command -v xcrun > /dev/null; then
  snabba=0; borjan=$SECONDS
  while [ $snabba -lt 3 ] && [ $((SECONDS - borjan)) -lt "${VANTA:-360}" ]; do
    nu=$SECONDS
    if perl -e 'alarm 40; exec @ARGV' xcrun simctl io booted screenshot "$LOGG.png" > /dev/null 2>&1 && [ $((SECONDS - nu)) -le 2 ]; then snabba=$((snabba + 1)); else snabba=0; fi
    sleep "${PAUS:-3}"
  done
  echo "Telefonen svarar snabbt: $([ $snabba = 3 ] && echo ja || echo nej), efter $((SECONDS - borjan)) s"
  [ $snabba = 3 ] || ps -Ao pcpu,comm | sort -rn | head -8
fi
for forsok in 1 2; do
  perl -e 'alarm shift; exec @ARGV or exit 127' "${GRANS:-900}" maestro test "$@" 2>&1 | tee "$LOGG"; kod=${PIPESTATUS[0]}
  [ $kod = 0 ] && exit 0
  # Faller ett steg på riktigt står det FAILED vid steget. Står det inte det är det verktyget som har gett upp.
  [ $kod = 142 ] || ! grep -q "FAILED" "$LOGG" || grep -qE 'IOSDriverTimeoutException|Exception in thread "main"|Simulator device failed to open' "$LOGG" || exit $kod
  echo "Verktyget i telefonen svarade inte (försök $forsok)"
  command -v xcrun > /dev/null && xcrun simctl terminate booted dev.mobile.maestro-driver-iosUITests.xctrunner 2> /dev/null
done
exit 1
