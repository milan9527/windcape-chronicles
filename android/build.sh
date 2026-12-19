#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sdk=${ANDROID_HOME:-"$HOME/Android/Sdk"}
bt=${BUILD_TOOLS:-"$sdk/build-tools/35.0.0"}
platform=${ANDROID_JAR:-"$sdk/platforms/android-35/android.jar"}
keys=${FENGJIA_KEYS:-"$HOME/.local/share/fengjia-android"}
version=$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)
output=${1:-"$PWD/out/Fengjia-${version:?Missing versionName}.apk"}
mkdir -p "$(dirname "$output")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
native() {
    if [[ -n ${ANDROID_RUNNER:-} ]]; then "$ANDROID_RUNNER" "$@"; else "$@"; fi
}
if [[ ! -e "$keys/release.p12" && ! -e "$keys/pass" ]]; then
    (
        umask 077
        mkdir -p "$keys"
        openssl rand -hex 32 > "$keys/pass"
        keytool -genkeypair -keystore "$keys/release.p12" -alias fengjia -storetype PKCS12 \
          -storepass:file "$keys/pass" -dname 'CN=Fengjia' -keyalg RSA -keysize 3072 -validity 15000
    )
fi
mkdir -p "$tmp/assets/lib" "$tmp/classes"
cp ../frontend/*.{js,css,jpg,webp} mobile/*.{js,css} "$tmp/assets/"
cp ../frontend/lib/{three.min.js,LICENSE} "$tmp/assets/lib/"
sed -e '/<!-- web-download -->/,/<!-- end-web-download -->/d' \
    -e 's|href="style.css">|href="style.css"><link rel="stylesheet" href="mobile.css">|' \
    -e 's|<script src="login.js">|<script src="mobile.js"></script><script src="login.js">|' \
    ../frontend/index.html > "$tmp/assets/index.html"
native "$bt/aapt2" compile --dir res -o "$tmp/res.zip"
native "$bt/aapt2" link -I "$platform" --manifest AndroidManifest.xml \
  -A "$tmp/assets" -o "$tmp/base.apk" "$tmp/res.zip"
javac --release 8 -encoding UTF-8 -classpath "$platform" -d "$tmp/classes" src/*.java
java -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$platform" \
  --output "$tmp" "$tmp"/classes/cn/fengjia/journey/*.class
(cd "$tmp" && jar uf base.apk classes.dex)
native "$bt/zipalign" -f 4 "$tmp/base.apk" "$tmp/aligned.apk"
signer=(java -jar "$bt/lib/apksigner.jar")
"${signer[@]}" sign --ks "$keys/release.p12" --ks-pass "file:$keys/pass" \
  --v4-signing-enabled false --out "$tmp/signed.apk" "$tmp/aligned.apk"
"${signer[@]}" verify --verbose --print-certs "$tmp/signed.apk"
native "$bt/zipalign" -c 4 "$tmp/signed.apk"
cp "$tmp/signed.apk" "$output"
sha256sum "$output"
