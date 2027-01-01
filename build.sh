#!/bin/sh
# Builds April Launcher.exe. Needs Node 22+, Go 1.22+ and esbuild (npm i -g esbuild, or point ESBUILD at a copy).
set -e
cd "$(dirname "$0")"
ESBUILD="${ESBUILD:-$(npm root -g)/esbuild}"
export ESBUILD
(cd discord && node scripts/build/lunar.mjs)
(cd launcher && node tools/catalog.cjs ../discord "$ESBUILD")
# Discord's half says its own version. If that isn't the one in update.json, everyone hears about a newer april forever
want=$(sed -n 's/^ *"discord": "\(.*\)",*$/\1/p' launcher/ui/version.json)
head -c 200 discord/dist/renderer.js | grep -q "Fatal $want," || { echo "lunar.mjs and version.json have different versions"; exit 1; }
rm -rf launcher/dist
cp -r discord/dist launcher/dist
(cd launcher && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H windowsgui" -o "../April Launcher.exe" .)
# April Discord.exe is the same program without a window: it puts april in Discord and opens it. It has its own name inside
(cd launcher && cp rsrc_windows_amd64.syso /tmp/april.syso && cp res/discord.syso rsrc_windows_amd64.syso && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H windowsgui -X main.only=discord" -o "../April Discord.exe" .; r=$?; cp /tmp/april.syso rsrc_windows_amd64.syso; exit $r)
(cd launcher && go run ./tools/release ..)
echo "April Launcher.exe, April Discord.exe, april.zip and update.json are ready"
