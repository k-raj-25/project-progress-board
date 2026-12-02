#!/usr/bin/env bash
# Claude Code status line that also reports your 5-hour and weekly usage to the
# Progress Board. Claude Code pipes session JSON to this script on stdin; the
# `rate_limits` field is present for Pro/Max plans after the first response.
#
# Setup (see README):
#   export PROGRESS_BOARD_URL="https://your-board.vercel.app"
#   export PROGRESS_BOARD_USAGE_TOKEN="<your usage token from Connect Claude on the board>"
#   ~/.claude/settings.json:
#     "statusLine": { "type": "command", "command": "~/.claude/statusline-usage.sh" }
#
# Requires: jq, curl.

input=$(cat)

board="${PROGRESS_BOARD_URL:-}"
token="${PROGRESS_BOARD_USAGE_TOKEN:-}"
stamp="${TMPDIR:-/tmp}/progress-board-usage.last"

limits=$(printf '%s' "$input" | jq -c '.rate_limits // empty' 2>/dev/null)

# Report at most once a minute, in the background, so the status line never waits.
if [ -n "$board" ] && [ -n "$token" ] && [ -n "$limits" ]; then
  now=$(date +%s)
  last=$(cat "$stamp" 2>/dev/null || echo 0)
  if [ $((now - last)) -ge 60 ]; then
    echo "$now" > "$stamp"
    (curl -fsS -m 5 -X POST "$board/api/usage" \
      -H "Authorization: Bearer $token" \
      -H "Content-Type: application/json" \
      --data "{\"rate_limits\":$limits}" >/dev/null 2>&1 &)
  fi
fi

# What Claude Code shows in the status line.
model=$(printf '%s' "$input" | jq -r '.model.display_name // "Claude"' 2>/dev/null)
five=$(printf '%s' "$input" | jq -r '.rate_limits.five_hour.used_percentage // empty | floor' 2>/dev/null)
week=$(printf '%s' "$input" | jq -r '.rate_limits.seven_day.used_percentage // empty | floor' 2>/dev/null)
line="$model"
[ -n "$five" ] && line="$line · 5h ${five}% used"
[ -n "$week" ] && line="$line · week ${week}% used"
printf '%s' "$line"
