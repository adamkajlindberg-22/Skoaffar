#!/bin/bash
# Bygger appen för Android och går igenom den i en emulator. Körs på Linux med KVM: bash apps/app/telefonprov/android.sh
source "$(dirname "$0")/gemensamt.sh"
export ANDROID_HOME="${ANDROID_HOME:-/usr/local/lib/android/sdk}"
SDK="$ANDROID_HOME/cmdline-tools/latest/bin"; export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$SDK"
# På GitHubs datorer lägger avdmanager telefonen på ett ställe och emulatorn letar på ett annat. Här får båda samma mapp.
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"
BILD="system-images;android-35;google_apis;x86_64"
if [ -n "${CI:-}" ]; then
  echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules > /dev/null
  sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
fi
kassabevis
(butiken) &
B=$!
( (yes || true) | sdkmanager --install emulator "$BILD" > "$UT/sdk.log" 2>&1 || { tail -20 "$UT/sdk.log"; exit 1; } ) &
K=$!
cd "$HAR/.."
CI=1 npx expo prebuild --platform android --clean --no-install > "$UT/prebuild.log" 2>&1 || { tail -40 "$UT/prebuild.log"; exit 1; }
# Provbutiken ligger på den egna datorn utan https, och kassan har provets eget bevis. Det är bara det här bygget som får lita på dem.
RES=android/app/src/main/res; mkdir -p $RES/raw $RES/xml; cp "$KARDUA_KASSATLS/rot.pem" $RES/raw/provrot.pem
echo '<network-security-config><base-config cleartextTrafficPermitted="true"><trust-anchors><certificates src="system"/><certificates src="@raw/provrot"/></trust-anchors></base-config></network-security-config>' > $RES/xml/provnat.xml
sed -i 's/<application /<application android:networkSecurityConfig="@xml\/provnat" /' android/app/src/main/AndroidManifest.xml
grep -q provnat android/app/src/main/AndroidManifest.xml
wait $B
(cd android && ./gradlew --no-daemon -q assembleRelease -PreactNativeArchitectures=x86_64 > "$UT/gradle.log" 2>&1) || { grep -nE "error:|FAILED|What went wrong" -A6 "$UT/gradle.log" | head -60; tail -30 "$UT/gradle.log"; exit 1; }
wait $K
echo no | avdmanager create avd -n kardua -k "$BILD" -d pixel_7 --force > /dev/null
emulator -list-avds | grep -qx kardua || { echo "Telefonen skapades inte i $ANDROID_AVD_HOME"; ls -la "$ANDROID_AVD_HOME" "$HOME/.config/.android/avd" 2> /dev/null; exit 1; }
emulator -accel-check || true
# Ibland startar den inte på första försöket. Då säger vi vad den skrev och försöker en gång till.
starta() {
  nohup emulator -avd kardua -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu swiftshader_indirect -memory 4096 -cores 4 "$@" > "$UT/emulator.log" 2>&1 &
  E=$!
  for _ in $(seq 120); do
    [ "$(timeout 5 adb shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ] && return 0
    kill -0 $E 2> /dev/null || break
    sleep 2
  done
  echo "Telefonen startade inte:"; tail -40 "$UT/emulator.log"; adb devices
  kill -9 $E 2> /dev/null || true; adb kill-server || true
  return 1
}
starta || starta -wipe-data
# Hela telefonen på svenska, som iPhone-provet. Appens eget språkval nollställs när provet tömmer appen.
# Strax efter starten stänger telefonen ibland dörren mitt i. Då frågar vi igen.
for n in $(seq 10); do timeout 20 adb root > /dev/null 2>&1 && break; [ "$n" = 10 ] && { echo "adb root gick inte"; adb devices; exit 1; }; sleep 3; done
sleep 2; timeout 60 adb wait-for-device
adb shell "setprop persist.sys.locale sv-SE; setprop sys.boot_completed 0; setprop ctl.restart zygote"
for _ in $(seq 90); do [ "$(timeout 5 adb shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ] && break; sleep 2; done
adb shell cmd package wait-for-handler --timeout 60000 > /dev/null 2>&1 || sleep 10
echo "Telefonen är igång: Android $(adb shell getprop ro.build.version.release | tr -d '\r'), $(adb shell getprop persist.sys.locale | tr -d '\r')"
for a in window_animation_scale transition_animation_scale; do adb shell settings put global $a 1; done
adb reverse tcp:3105 tcp:3105; adb reverse tcp:3106 tcp:3106; adb reverse tcp:3107 tcp:3107
adb install -r android/app/build/outputs/apk/release/app-release.apk
# Chrome visar annars sin egen välkomstruta första gången, framför kassan.
adb shell 'echo "chrome --disable-fre --no-first-run --no-default-browser-check" > /data/local/tmp/chrome-command-line'; adb shell am set-debug-app --persistent com.android.chrome
maestro_finns
adb logcat -c
K2=0; kor 4-kassan-trasig 5-kassan-i-webben || K2=1
adb logcat -d -s ReactNativeJS:V AndroidRuntime:E > "$UT/logg.txt" || true
exit $K2
