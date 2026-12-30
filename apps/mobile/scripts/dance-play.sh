#!/usr/bin/env bash
# M6d: films Sam's dance move after each job in the real app, with everything moving (see
# .github/workflows/dance-play.yml). Each game is played with still pictures up to its reward (the phone test tools
# need a quiet screen); then everything is set moving, the film starts, "Home" is pressed and he dances.
mkdir -p film
link() { adb shell am start -a android.intent.action.VIEW -d "grumani://test/$1" app.grumani >/dev/null; sleep 2; }
flow() { maestro test apps/mobile/e2e-play/$1.yaml || { adb exec-out screencap -p > film/$1-stopped.png; return 1; }; }
film() {
flow dance-$1 || return 1
adb shell uiautomator dump /sdcard/ui.xml >/dev/null; adb pull /sdcard/ui.xml film/ui.xml >/dev/null
read -r X Y < <(python3 - <<'PY'
import re
s=open('film/ui.xml').read()
n=[m for m in re.findall(r'<node[^>]*>',s) if 'reward-nice' in m][0]
a,b,c,d=map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n).groups())
print((a+c)//2,(b+d)//2)
PY
)
echo "$1: Home at $X $Y"
link moving
adb logcat -c
adb shell screenrecord --size 540x1200 --bit-rate 6000000 --time-limit 30 /sdcard/dance.mp4 &
sleep 2
adb shell input tap $X $Y
sleep 11
adb exec-out screencap -p > film/dance-$2-$1-end.png
adb shell pkill -2 screenrecord; sleep 3
adb pull /sdcard/dance.mp4 film/dance-$2-$1.mp4
adb logcat -d | grep -E "FATAL|ReactNativeJS" > film/dance-$2-$1.log
link still
}
flow dance-setup || exit 1
film feed day0; film brain day0
flow dance-day10 || exit 1
film wash day10; film gym day10
ls -la film
