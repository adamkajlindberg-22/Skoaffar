# Används av iphone.sh och android.sh. Provbutiken på den egna datorn, och Maestro som trycker på skärmen.
set -euo pipefail
HAR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROT="$(cd "$HAR/../../.." && pwd)"
UT="$HAR/ut"
mkdir -p "$UT"

# Shopifys inbyggda kassa öppnar bara https. Provet gör ett eget bevis som bara den här provtelefonen litar på.
kassabevis() {
  export KARDUA_KASSATLS="$(mktemp -d)"
  (
    cd "$KARDUA_KASSATLS"
    printf "[req]\ndistinguished_name=dn\nprompt=no\n[dn]\nCN=Kardua prov\n[rot]\nbasicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign\nsubjectKeyIdentifier=hash\n" > rot.txt
    printf "subjectAltName=DNS:localhost\nextendedKeyUsage=serverAuth\nbasicConstraints=CA:FALSE\n" > bevis.txt
    openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 30 -config rot.txt -extensions rot -keyout rotnyckel.pem -out rot.pem
    openssl req -newkey rsa:2048 -nodes -subj "/CN=localhost" -keyout nyckel.pem -out begaran.pem
    openssl x509 -req -in begaran.pem -CA rot.pem -CAkey rotnyckel.pem -CAcreateserial -days 30 -sha256 -extfile bevis.txt -out bevis.pem
  ) 2> "$UT/tls.log" || { cat "$UT/tls.log"; exit 1; }
}

butiken() {
  (cd "$ROT" && npm run -s prov bygg > "$UT/provbygge.log" 2>&1) || { tail -40 "$UT/provbygge.log"; exit 1; }
  (cd "$ROT" && nohup npm run -s prov start > "$UT/provbutiken.log" 2>&1 &)
  for _ in $(seq 60); do curl -sf -o /dev/null http://localhost:3105/sv && return; sleep 1; done
  echo "Provbutiken startade inte"; tail -40 "$UT/provbutiken.log"; exit 1
}

maestro_finns() {
  command -v maestro > /dev/null || { curl -fsSL "https://get.maestro.mobile.dev" | bash > /dev/null; export PATH="$PATH:$HOME/.maestro/bin"; }
  maestro --version
}

# En sko som är uppmätt, har foto och finns i många storlekar.
skon() {
  curl -sf http://localhost:3105/api/skor/sv | node -e '
    let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => {
      const { skor } = JSON.parse(s), sko = skor.filter((x) => x.kategori === "sneakers" && x.storlekar.filter((y) => y.iLager && y.matt).length > 5)[0];
      process.stdout.write(sko.handle);
    })'
}

# Kör alla flöden även om ett faller, så att alla bilder kommer med. De läggs också i loggen, se skript/ark.mjs.
kor() {
  local sko fel=0; sko="$(skon)"; echo "Provar med skon $sko"
  for f in 1-kop 2-skarmar 3-betala "$@"; do
    bash "$ROT/skript/maestro.sh" --env SKO="$sko" --test-output-dir "$UT/$f" --debug-output "$UT/$f" "$HAR/$f.yaml" || fel=1
  done
  (cd "$ROT/apps/webb" && node "$ROT/skript/ark.mjs" "$UT") || true
  return $fel
}
