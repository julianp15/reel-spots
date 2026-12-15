#!/bin/bash
# Keeps Reel Spots checking for new links in the background (starts at login).
#   ./run-in-background.sh        turn it on
#   ./run-in-background.sh off    turn it off
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
LABEL="com.reelspots.watch"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
PY="$(command -v python3)"
# Apple's /usr/bin/python3 is a stand-in that macOS privacy checks see instead of the real Python.
# Launch the Python.app binary directly so its Full Disk Access applies to the watcher.
APP_PY="$(dirname "$("$PY" -c 'import os,sys;print(os.path.realpath(sys.executable))')")/../Library/Frameworks/Python3.framework/Versions/Current/Resources/Python.app/Contents/MacOS/Python"
for c in "$APP_PY" /Library/Developer/CommandLineTools/Library/Frameworks/Python3.framework/Versions/Current/Resources/Python.app/Contents/MacOS/Python; do
  if [ -x "$c" ]; then PY="$c"; break; fi
done

if [ "$1" = "off" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  rm -f "$PLIST"
  echo "Reel Spots background watcher is off."
  exit 0
fi

mkdir -p "$DIR/logs" "$HOME/Library/LaunchAgents"
cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>$PY</string>
    <string>$DIR/reelspots.py</string>
    <string>watch</string>
    <string>--every</string>
    <string>60</string>
  </array>
  <key>WorkingDirectory</key><string>$DIR</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$DIR/logs/reelspots.log</string>
  <key>StandardErrorPath</key><string>$DIR/logs/reelspots.log</string>
</dict>
</plist>
EOF

launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Reel Spots is now running in the background."
echo "Log: $DIR/logs/reelspots.log   (tail -f it to watch)"
