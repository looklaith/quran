#!/bin/sh
# Mac only: copy the current website into the iPhone app (tajweed quran), then check it.
# Run from ~/quran:   git pull && sh ios-update.sh
set -e
cd "$(dirname "$0")"
rm -rf www && mkdir www
cp -R index.html app.js manifest.json icon-192.png icon-512.png privacy.html data fonts www/
npx cap copy ios
P=ios/App/App/public
ok=1
for k in thRow fimg grpPresets ku.asan tsbBtn; do
  n=$(grep -c "$k" "$P/index.html" "$P/app.js" | awk -F: '{s+=$2} END {print s}')
  echo "$k: $n"
  [ "$n" -gt 0 ] || ok=0
done
[ -f "$P/data/hi.hindi.json" ] && [ -f "$P/data/ku.asan.json" ] || ok=0
if [ "$ok" = 1 ]; then echo "ALL GOOD - تمام"; else echo "PROBLEM - send a photo / أرسل صورة"; fi
