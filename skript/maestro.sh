#!/bin/bash
# Kör ett Maestro-prov med tidsgräns: bash skript/maestro.sh <samma ord som efter "maestro test">
# Verktyget hänger sig ibland när telefonen är seg. Då avbryts det och provas en gång till. Ett prov som faller på riktigt körs inte om.
for forsok in 1 2; do
  perl -e 'alarm shift; exec @ARGV or exit 127' "${GRANS:-900}" maestro test "$@"; kod=$?
  [ $kod = 142 ] || exit $kod
  echo "Maestro hängde sig (försök $forsok)"
  command -v xcrun > /dev/null && xcrun simctl terminate booted dev.mobile.maestro-driver-iosUITests.xctrunner 2> /dev/null
done
exit 1
