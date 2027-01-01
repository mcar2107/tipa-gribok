set -eu
app="dist/Типа грибок.app"
args=(-arch arm64 -arch x86_64)
if [[ "${1:-}" = test ]]; then
    app=dist/TipaSmoke.app
    args=(-arch arm64 -DSMOKE_TEST)
fi
dir="$app/Contents"
mkdir -p "$dir/MacOS" "$dir/Resources"
cp macos/Info.plist "$dir"
cp dist/game.html "$dir/Resources/"
if [[ -f macos/Game.icns ]]; then cp macos/Game.icns "$dir/Resources/"; fi
clang -fobjc-arc -O2 -mmacosx-version-min=12.0 "${args[@]}" -framework Cocoa -framework WebKit macos/main.m -o "$dir/MacOS/TipaGribok"
codesign -fs - "$app"
codesign --verify --strict "$app"
