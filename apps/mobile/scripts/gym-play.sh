#!/usr/bin/env bash
# Plays the gym game on the emulator with everything moving (see .github/workflows/gym-play.yml).
mkdir -p film
play() {
maestro test apps/mobile/e2e-play/$1.yaml || { adb exec-out screencap -p > film/$1-stopped.png; return 1; }
find . "$HOME/.maestro" -name "$1-howto*.png" -not -path "./film/*" -exec cp {} film/ \; 2>/dev/null
adb shell uiautomator dump /sdcard/ui.xml >/dev/null; adb pull /sdcard/ui.xml film/ui.xml >/dev/null
read -r X Y < <(python3 - <<'PY'
import re
s=open('film/ui.xml').read()
n=[m for m in re.findall(r'<node[^>]*>',s) if 'gym-lift' in m][0]
a,b,c,d=map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n).groups())
print((a+c)//2,(b+d)//2)
PY
)
echo "Lift at $X $Y"
adb shell settings put system show_touches 1
adb shell am start -a android.intent.action.VIEW -d "grumani://test/moving" app.grumani >/dev/null
adb logcat -c
sleep 3
adb shell screenrecord --size 540x1200 --bit-rate 6000000 --time-limit 60 /sdcard/gym.mp4 &
sleep 2
# The taps run on the phone itself, at uneven moments, so they land all over the bar.
adb shell "for w in 0.9 1.3 0.7 1.1 1.45 0.8 1.25 0.95 1.05 1.35 0.75 1.15 0.85 1.4 1.0 1.2 0.9 1.3 0.7 1.1; do input tap $X $Y; sleep \$w; done"
sleep 4
adb shell pkill -2 screenrecord; sleep 3
adb pull /sdcard/gym.mp4 film/$1.mp4
adb logcat -d | grep -E "GYM|FATAL|ReactNativeJS" > film/$1.log
cat film/$1.log
adb exec-out screencap -p > film/$1-end.png
}
play gym-play && play gym-play-later
