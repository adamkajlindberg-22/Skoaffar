#!/bin/bash
# Bygger appen för iPhone-simulatorn och går igenom den. Körs på en Mac: bash apps/app/telefonprov/iphone.sh
source "$(dirname "$0")/gemensamt.sh"
TELEFON="${TELEFON:-iPhone 17}"
# En lånad Mac börjar med att söka igenom hela disken, samtidigt som vi bygger. Det behövs inte här.
[ -z "${CI:-}" ] || sudo mdutil -a -i off > /dev/null 2>&1 || true
# Shopifys inbyggda kassa öppnar bara https. Provet gör ett eget bevis som bara den här simulatorn litar på.
export KARDUA_KASSATLS="$(mktemp -d)"
(
  cd "$KARDUA_KASSATLS"
  printf "[req]\ndistinguished_name=dn\nprompt=no\n[dn]\nCN=Kardua prov\n[rot]\nbasicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign\nsubjectKeyIdentifier=hash\n" > rot.txt
  printf "subjectAltName=DNS:localhost\nextendedKeyUsage=serverAuth\nbasicConstraints=CA:FALSE\n" > bevis.txt
  openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 30 -config rot.txt -extensions rot -keyout rotnyckel.pem -out rot.pem
  openssl req -newkey rsa:2048 -nodes -subj "/CN=localhost" -keyout nyckel.pem -out begaran.pem
  openssl x509 -req -in begaran.pem -CA rot.pem -CAkey rotnyckel.pem -CAcreateserial -days 30 -sha256 -extfile bevis.txt -out bevis.pem
) 2> "$UT/tls.log" || { cat "$UT/tls.log"; exit 1; }
butiken &
B=$!
cd "$HAR/.."
CI=1 npx expo prebuild --platform ios --clean --no-install > "$UT/prebuild.log" 2>&1 || { tail -40 "$UT/prebuild.log"; exit 1; }
(cd ios && pod install > "$UT/pod.log" 2>&1) || { tail -60 "$UT/pod.log"; exit 1; }
SCHEMA="$(basename ios/*.xcworkspace .xcworkspace)"
xcodebuild -workspace "ios/$SCHEMA.xcworkspace" -scheme "$SCHEMA" -configuration Release -sdk iphonesimulator -destination "generic/platform=iOS Simulator" \
  -derivedDataPath ios/bygge ARCHS=arm64 ONLY_ACTIVE_ARCH=YES CODE_SIGNING_ALLOWED=NO COMPILER_INDEX_STORE_ENABLE=NO > "$UT/xcode.log" 2>&1 \
  || { grep -nE "error:|BUILD FAILED" "$UT/xcode.log" | head -30; tail -30 "$UT/xcode.log"; exit 1; }
wait $B
xcrun simctl boot "$TELEFON" || true
xcrun simctl bootstatus "$TELEFON" -b > /dev/null
xcrun simctl spawn booted defaults write "Apple Global Domain" AppleLanguages -array sv-SE
xcrun simctl spawn booted defaults write "Apple Global Domain" AppleLocale -string sv_SE
xcrun simctl shutdown "$TELEFON"; xcrun simctl boot "$TELEFON"; xcrun simctl bootstatus "$TELEFON" -b > /dev/null
xcrun simctl install booted "$(ls -d ios/bygge/Build/Products/Release-iphonesimulator/*.app | head -1)"
xcrun simctl keychain booted add-root-cert "$KARDUA_KASSATLS/rot.pem"
curl -s --cacert "$KARDUA_KASSATLS/rot.pem" -o /dev/null -w "Kassan över https: %{http_code}\n" https://localhost:3107/kassa/prov
# Den allra första starten efter en installation är långsam i simulatorn. Den görs här, och sedan börjar provet om från en tom app.
xcrun simctl launch booted se.kardua.app > /dev/null && sleep 20 && xcrun simctl terminate booted se.kardua.app || true
maestro_finns
fel=0; kor 4-kassan-trasig 5-kassan-i-webben || fel=1
# Vad sade telefonen om kassan? Bra att ha när något faller.
xcrun simctl spawn booted log show --last 40m --style compact --predicate 'process == "Kardua" AND (eventMessage CONTAINS[c] "checkout" OR eventMessage CONTAINS[c] "kassan" OR eventMessage CONTAINS "Attempt to present")' 2> /dev/null | cut -c1-260 | sort -u | tail -40 || true
exit $fel
