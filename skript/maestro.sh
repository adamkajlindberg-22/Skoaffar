#!/bin/bash
# Kör ett Maestro-prov med tidsgräns: bash skript/maestro.sh <samma ord som efter "maestro test">
# Ibland hinner verktyget inte starta i telefonen, öppnar inte en länk eller hänger sig. Då provas det en gång till. Ett prov som faller på riktigt körs inte om.
export MAESTRO_DRIVER_STARTUP_TIMEOUT="${MAESTRO_DRIVER_STARTUP_TIMEOUT:-300000}"
LOGG="$(mktemp)"
# Strax efter ett bygge kan en lånad dator behöva 20 sekunder för en enda skärmbild. Provet väntar tills den har lugnat sig, högst fyra minuter.
karnor="$(getconf _NPROCESSORS_ONLN)"
last() { if [ -r /proc/loadavg ]; then cut -d" " -f1 /proc/loadavg; else sysctl -n vm.loadavg | tr -d "{}" | awk '{print $1}'; fi; }
for i in $(seq 0 24); do
  nu="$(last | tr , .)"; awk -v l="$nu" -v k="$karnor" 'BEGIN { exit !(l < k * 1.5) }' && break
  [ "$i" = 24 ] || sleep "${PAUS:-10}"
done
echo "Datorns last är $nu med $karnor kärnor"
for forsok in 1 2; do
  perl -e 'alarm shift; exec @ARGV or exit 127' "${GRANS:-900}" maestro test "$@" 2>&1 | tee "$LOGG"; kod=${PIPESTATUS[0]}
  [ $kod = 0 ] && exit 0
  [ $kod = 142 ] || grep -qE 'IOSDriverTimeoutException|Exception in thread "main"|Simulator device failed to open' "$LOGG" || exit $kod
  echo "Verktyget i telefonen svarade inte (försök $forsok)"
  command -v xcrun > /dev/null && xcrun simctl terminate booted dev.mobile.maestro-driver-iosUITests.xctrunner 2> /dev/null
done
exit 1
