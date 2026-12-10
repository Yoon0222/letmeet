#!/usr/bin/env bash
# Git Bash(Windows)에서 adb 의 폰 경로(/sdcard/...)가 C:/Program Files/Git/... 로 바뀌는 것을 막는 래퍼 (LESSONS L15).
# 사용: scripts/harness/adb.sh shell input tap 100 200
export MSYS_NO_PATHCONV=1
exec adb "$@"
