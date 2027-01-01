#!/bin/bash
# Kör ett Maestro-prov med tidsgräns: bash skript/maestro.sh <samma ord som efter "maestro test">
# Ibland hinner verktyget inte starta i telefonen, öppnar inte en länk eller hänger sig. Då provas det en gång till. Ett prov som faller på riktigt körs inte om.
export MAESTRO_DRIVER_STARTUP_TIMEOUT="${MAESTRO_DRIVER_STARTUP_TIMEOUT:-300000}"
LOGG="$(mktemp)"
for forsok in 1 2; do
  perl -e 'alarm shift; exec @ARGV or exit 127' "${GRANS:-900}" maestro test "$@" 2>&1 | tee "$LOGG"; kod=${PIPESTATUS[0]}
  [ $kod = 0 ] && exit 0
  [ $kod = 142 ] || grep -qE 'IOSDriverTimeoutException|Exception in thread "main"|Simulator device failed to open' "$LOGG" || exit $kod
  echo "Verktyget i telefonen svarade inte (försök $forsok)"
  command -v xcrun > /dev/null && xcrun simctl terminate booted dev.mobile.maestro-driver-iosUITests.xctrunner 2> /dev/null
done
exit 1
