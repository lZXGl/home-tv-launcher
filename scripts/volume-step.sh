#!/usr/bin/env bash
set -u
case "${1:-}" in
  up)
    wpctl set-mute @DEFAULT_AUDIO_SINK@ 0 2>/dev/null || true
    wpctl set-volume -l 1.5 @DEFAULT_AUDIO_SINK@ 5%+ 2>/dev/null || true
    ;;
  down)
    wpctl set-volume @DEFAULT_AUDIO_SINK@ 5%- 2>/dev/null || true
    ;;
  mute)
    wpctl set-mute @DEFAULT_AUDIO_SINK@ toggle 2>/dev/null || true
    ;;
esac
if [ -f /tmp/tv-volume-osd.pid ]; then
  kill -USR1 "$(cat /tmp/tv-volume-osd.pid)" 2>/dev/null || true
fi
