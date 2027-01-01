#!/bin/bash
# Bygger appen för iPhone-simulatorn och går igenom den. Körs på en Mac: bash apps/app/telefonprov/iphone.sh
source "$(dirname "$0")/gemensamt.sh"
TELEFON="${TELEFON:-iPhone 17}"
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
maestro_finns
kor
