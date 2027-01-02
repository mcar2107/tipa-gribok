#!/bin/bash
set -euo pipefail

app="dist/Типа грибок.app"
html=dist/game.html
args=(-arch arm64 -arch x86_64)
if [[ "${1:-}" = test ]]; then
    app=dist/TipaSmoke.app
    html=dist/smoke.html
    args=(-DSMOKE_TEST)
fi
dir="$app/Contents"
mkdir -p "$dir/MacOS" "$dir/Resources"
cp macos/Info.plist "$dir"
version=$(node -p "require('./package.json').version")
plutil -replace CFBundleShortVersionString -string "$version" "$dir/Info.plist"
plutil -replace CFBundleVersion -string "$version" "$dir/Info.plist"
cp "$html" "$dir/Resources/game.html"
cp macos/Game.icns "$dir/Resources/"
clang -fobjc-arc -O2 -mmacosx-version-min=12.0 "${args[@]}" -framework Cocoa -framework WebKit -framework UniformTypeIdentifiers macos/main.m -o "$dir/MacOS/TipaGribok"
codesign -fs - "$app"
codesign --verify --strict --all-architectures "$app"
